import { execFileSync } from 'node:child_process'
import { randomBytes, X509Certificate } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'
import { dirname, join } from 'node:path'
import { localHost, secureVpnServer, vpnNetwork } from './vpn.mjs'

const config = join(homedir(), '.config', 'skillroute-vpn')
const service = 'skillroute-vpn.service'

export function loadCredentials(dir = config) {
  const read = (file) => readFileSync(join(dir, file))
  return {
    ...JSON.parse(read('access.json')),
    key: read('server.key'),
    cert: read('server.pem'),
    ca: read('issuer.pem'),
  }
}

// A chave emissora e a cópia sem senha da chave do cliente são temporárias.
export function issue(dir, host, network) {
  vpnNetwork(host, network)
  if (existsSync(dir))
    throw Error('Configuração existente. Para renovar, siga o procedimento no README.')
  mkdirSync(dirname(dir), { recursive: true, mode: 0o700 })
  const stage = mkdtempSync(dir + '.tmp-')
  const temporary = join(stage, 'work')
  mkdirSync(temporary, { mode: 0o700 })
  const password = randomBytes(18).toString('base64url')
  const openssl = (args, input) =>
    execFileSync('openssl', args, { cwd: stage, input, stdio: ['pipe', 'pipe', 'pipe'] })
  const common = ['-newkey', 'rsa:2048', '-nodes', '-sha256']
  try {
    const id = randomBytes(5).toString('hex')
    openssl([
      'req',
      '-x509',
      ...common,
      '-days',
      '366',
      '-subj',
      '/CN=SkillRoute ' + id,
      '-addext',
      'basicConstraints=critical,CA:TRUE,pathlen:0',
      '-addext',
      'keyUsage=critical,keyCertSign,cRLSign',
      '-keyout',
      'work/issuer.key',
      '-out',
      'issuer.pem',
    ])
    openssl(['x509', '-in', 'issuer.pem', '-outform', 'DER', '-out', 'SkillRoute.cer'])
    function sign(name, cn, extensions) {
      const key = name === 'server' ? 'server.key' : 'work/client.key'
      openssl([
        'req',
        '-new',
        ...common,
        '-subj',
        '/CN=' + cn,
        '-keyout',
        key,
        '-out',
        'work/request.csr',
      ])
      writeFileSync(
        join(temporary, 'extensions'),
        'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\n' +
          extensions +
          '\n',
      )
      openssl([
        'x509',
        '-req',
        '-in',
        'work/request.csr',
        '-CA',
        'issuer.pem',
        '-CAkey',
        'work/issuer.key',
        '-set_serial',
        '0x' + randomBytes(16).toString('hex'),
        '-days',
        '365',
        '-sha256',
        '-extfile',
        'work/extensions',
        '-out',
        name + '.pem',
      ])
    }
    sign('server', host, 'extendedKeyUsage=serverAuth\nsubjectAltName=IP:' + host)
    sign('work/client', 'SkillRoute dispositivo ' + id, 'extendedKeyUsage=clientAuth')
    openssl(
      [
        'pkcs12',
        '-export',
        '-inkey',
        'work/client.key',
        '-in',
        'work/client.pem',
        '-name',
        'SkillRoute ' + id,
        '-out',
        'SkillRoute.pfx',
        '-passout',
        'stdin',
      ],
      password + '\n',
    )
    const fingerprint = new X509Certificate(readFileSync(join(temporary, 'client.pem'))).fingerprint256
    writeFileSync(
      join(stage, 'access.json'),
      JSON.stringify({ host, network, fingerprint }, null, 2) + '\n',
      { mode: 0o600 },
    )
    rmSync(temporary, { recursive: true })
    renameSync(stage, dir)
    return password
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}

export function unit(root, node, docker) {
  for (const path of [root, node, docker])
    if (!/^\/[a-zA-Z0-9_.\/-]+$/.test(path))
      throw Error('Use caminhos absolutos simples, sem espaços, para o serviço.')
  return [
    '[Unit]',
    'Description=SkillRoute - diretorio privado por HTTPS',
    '',
    '[Service]',
    'WorkingDirectory=' + root,
    'ExecStartPre=' + docker + ' compose start db',
    'ExecStart=' + node + ' scripts/cyber.mjs secure',
    'ExecStartPost=' + node + ' scripts/vpn-setup.mjs check',
    'Restart=on-failure',
    'RestartSec=15',
    'UMask=0077',
    'NoNewPrivileges=true',
    'Environment=NEXT_TELEMETRY_DISABLED=1',
    '',
    '[Install]',
    'WantedBy=default.target',
    '',
  ].join('\n')
}

export async function checkDirectory() {
  for (let attempt = 0; attempt < 20; attempt++) {
    const response = await fetch('http://127.0.0.1:3200/api/data', {
      signal: AbortSignal.timeout(2000),
      redirect: 'error',
    }).catch(() => null)
    if (response?.ok) {
      const d = await response.json()
      if (
        d.directory === true &&
        d.write === false &&
        d.demo === false &&
        d.provider === false &&
        d.teamsEnabled === false
      )
        return
      throw new Error('Modo incompatível. Confira o processo na porta 3200.')
    }
    await sleep(1000)
  }
  throw new Error('O diretório não respondeu. Verifique o banco, a migração e a porta 3200.')
}

function install() {
  const credentials = loadCredentials()
  localHost(credentials.host)
  secureVpnServer(credentials.host, credentials.network, credentials).close()
  if (!existsSync('.next/BUILD_ID') || !existsSync('.env'))
    throw Error('Prepare .env e npm run build primeiro.')
  const docker = execFileSync('which', ['docker'], { encoding: 'utf8' }).trim()
  const systemctl = (...args) => execFileSync('systemctl', ['--user', ...args], { stdio: 'inherit' })
  systemctl('show', '--property=Version', '--value')
  const path = join(homedir(), '.config/systemd/user', service)
  const text = unit(process.cwd(), process.execPath, docker)
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  if (existsSync(path)) {
    if (readFileSync(path, 'utf8') !== text)
      throw Error('Já existe outra unidade ' + path + '. Verifique antes de substituir.')
  } else writeFileSync(path, text, { flag: 'wx', mode: 0o600 })
  systemctl('daemon-reload')
  systemctl('enable', service)
  systemctl('restart', service)
  console.log(
    'Diretório iniciado. Abra https://' + credentials.host + ':3200 pelo dispositivo autorizado.',
  )
  console.log(
    'Após confirmar o funcionamento, habilite o início sem sessão com loginctl enable-linger "$USER".',
  )
}

if (import.meta.main) {
  process.umask(0o077)
  const [command, host, network] = process.argv.slice(2)
  try {
    if (command === 'setup') {
      if (!process.stdout.isTTY) throw Error('Execute em terminal privado para receber a senha do PFX.')
      localHost(host)
      const password = issue(config, host, network)
      const ca = new X509Certificate(loadCredentials().ca)
      console.log('Transfira apenas SkillRoute.cer e SkillRoute.pfx de ' + config + ' por canal seguro.')
      console.log('SHA-256 de SkillRoute.cer', ca.fingerprint256.replaceAll(':', ''))
      console.log('Senha do PFX (exibida uma única vez)', password)
      console.log('Depois da instalação no dispositivo, execute npm run vpn -- install')
      console.log('Endereço https://' + host + ':3200')
    } else if (command === 'install') install()
    else if (command === 'check') {
      await checkDirectory()
      console.log('O diretório local respondeu em modo de consulta.')
    } else
      throw Error(
        'Use npm run vpn -- setup <IP do servidor> <faixa da VPN, como 10.0.0.100-200> ou npm run vpn -- install ou check',
      )
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

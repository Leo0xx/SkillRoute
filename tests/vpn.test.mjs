import { checkServerIdentity } from 'node:tls'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'

import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request as https } from 'node:https'
import { once } from 'node:events'
import { vpnServer, secureVpnServer, vpnNetwork } from '../scripts/vpn.mjs'
import { issue, loadCredentials, unit } from '../scripts/vpn-setup.mjs'

const host = '192.168.1.10'
const client = '10.0.0.5'
test('recusa configuração aberta, pública ou idêntica', () => {
  for (const ip of ['0.0.0.0', '8.8.8.8', host, undefined, '10.0.0.0/8']) {
    assert.throws(() => vpnServer(host, ip))
    assert.throws(() => vpnServer(ip, host))
  }
})
test('valida origem, endereço do socket e métodos antes de encaminhar', async (t) => {
  const backend = createServer((req, res) => res.end(req.headers.origin || req.url))
  const proxy = vpnServer(host, client)
  for (const service of [backend, proxy]) {
    await new Promise((resolve, reject) =>
      service.once('error', reject).listen(service === backend ? 3200 : 0, '127.0.0.1', resolve),
    )
    t.after(() => service.close())
  }
  const url = 'http://127.0.0.1:' + proxy.address().port
  const headers = { host: host + ':3200', 'x-forwarded-for': client, connection: 'close' }
  const call = async (path, method = 'GET', origin) => {
    const { request } = await import('node:http')
    return new Promise((resolve, reject) => {
      request(
        url + path,
        { method, headers: origin ? { ...headers, origin } : headers },
        async (res) => {
          let body = ''
          for await (const chunk of res) body += chunk
          resolve([res.statusCode, body])
        },
      )
        .on('error', reject)
        .end(method === 'POST' ? '{}' : undefined)
    })
  }
  assert.equal((await call('/api/data'))[0], 403)
  proxy.prependListener('connection', (socket) =>
    Object.defineProperty(socket, 'remoteAddress', { value: client }),
  )
  assert.deepEqual(await call('/api/data'), [200, '/api/data'])
  const origin = 'http://' + headers.host
  assert.equal((await call('/api/import', 'POST', origin))[0], 405)
  assert.equal((await call('/api/assistant', 'POST', 'http://other'))[0], 403)
  assert.deepEqual(await call('/api/assistant', 'POST', origin), [200, 'http://127.0.0.1:3200'])
})

test('DHCP aceita as duas pontas e rejeita vizinhos, faixa aberta ou pública', () => {
  for (const network of [
    undefined,
    '0.0.0.0/0',
    '8.8.8.1-12',
    '10.0.0.5',
    '10.0.0.0/24',
    '10.0.0.0-256',
    '10.0.0.100-200-220',
    '192.168.0.1-192.168.1.1',
    '172.15.0.1-9',
    '10.0.0.200-100',
    '10.0.0.001-5',
  ])
    assert.throws(() => vpnNetwork(host, network))
  for (const network of ['10.0.0.100-200', '10.0.0.100-10.0.0.200']) {
    const allowed = vpnNetwork(host, network)
    for (const end of [100, 121, 122, 200]) assert(allowed('10.0.0.' + end))
    for (const end of [1, 99, 201, 254]) assert(!allowed('10.0.0.' + end))
    assert(!allowed('10.0.1.121') && !allowed('::1'))
  }
  assert(!vpnNetwork(host, '192.168.1.1-50')(host))
  assert.throws(() => vpnServer(host, '10.0.0.100-200'))
})

test('serviço usa o Node do operador e inicia o banco existente, sem precisar de um terminal', () => {
  const config = unit('/home/test/SkillRoute', '/opt/bin/node', '/usr/bin/docker')
  assert.match(config, /ExecStartPre=\/usr\/bin\/docker compose start db/)
  assert.match(config, /ExecStart=\/opt\/bin\/node scripts\/cyber.mjs secure/)
  assert.match(config, /WantedBy=default.target/)
  assert.throws(() => unit('/home/test\nExecStart=/example', '/bin/node', '/bin/docker'))
})

test('HTTPS exige certificado específico e rede autorizada mesmo após troca de IP', async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'skillroute-test-'))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const dir = join(tmp, 'private')
  const network = '10.0.0.100-200'
  const passphrase = issue(dir, host, network)
  assert.throws(() => issue(dir, host, network))
  assert.deepEqual(readdirSync(dir).sort(), [
    'SkillRoute.cer',
    'SkillRoute.pfx',
    'access.json',
    'issuer.pem',
    'server.key',
    'server.pem',
  ])
  const credentials = loadCredentials(dir)
  const pfx = readFileSync(join(dir, 'SkillRoute.pfx'))
  assert.throws(() => secureVpnServer('192.168.1.20', network, credentials))
  let address = '10.0.0.121'
  const backend = createServer((req, res) => res.end(req.headers.origin || req.url))
  function proxyWith(options) {
    const proxy = secureVpnServer(host, network, options)
    // Só a origem é simulada. O handshake TLS e os dois sockets usam loopback.
    proxy.prependListener('secureConnection', (socket) =>
      Object.defineProperty(socket, 'remoteAddress', { value: address }),
    )
    return proxy
  }
  const proxy = proxyWith(credentials)
  const revoked = proxyWith({ ...credentials, fingerprint: 'AA:'.repeat(31) + 'AA' })
  for (const server of [backend, proxy, revoked]) {
    server.listen(server === backend ? 3200 : 0, '127.0.0.1')
    await once(server, 'listening')
    t.after(() => server.close())
  }
  const authority = host + ':3200'
  const call = ({
    server = proxy,
    signed = true,
    path = '/api/data',
    method = 'GET',
    headers = {},
  } = {}) =>
    new Promise((resolve, reject) => {
      const req = https(
        {
          host: '127.0.0.1',
          port: server.address().port,
          agent: false,
          checkServerIdentity: (_hostname, cert) => checkServerIdentity(host, cert),
          ca: credentials.ca,
          ...(signed ? { pfx, passphrase } : {}),
          method,
          path,
          headers: { host: authority, ...headers },
          timeout: 3000,
        },
        async (res) => {
          let body = ''
          for await (const part of res) body += part
          resolve([res.statusCode, body])
        },
      )
      req.on('error', reject).on('timeout', () => req.destroy(Error('Tempo esgotado')))
      req.end(method === 'POST' ? '{}' : undefined)
    })
  await assert.rejects(call({ signed: false }), /certificate|alert|ECONNRESET|socket hang up/i)
  assert.deepEqual(await call(), [200, '/api/data'])
  address = '10.0.0.122'
  assert.deepEqual(await call({ path: '/api/photos/1' }), [200, '/api/photos/1'])
  assert.equal((await call({ server: revoked }))[0], 403)
  assert.equal((await call({ headers: { host: 'outro' } }))[0], 403)
  const headers = { origin: 'https://' + authority }
  assert.equal((await call({ path: '/api/data', method: 'POST', headers }))[0], 405)
  assert.equal(
    (
      await call({ path: '/api/assistant', method: 'POST', headers: { origin: 'http://' + authority } })
    )[0],
    403,
  )
  assert.deepEqual(await call({ path: '/api/assistant', method: 'POST', headers }), [
    200,
    'http://127.0.0.1:3200',
  ])
  for (const end of [100, 200]) {
    address = '10.0.0.' + end
    assert.equal((await call())[0], 200)
  }
  for (const end of [99, 201]) {
    address = '10.0.0.' + end
    assert.equal((await call({ headers: { 'x-forwarded-for': '10.0.0.121' } }))[0], 403)
  }
})

// Use a separate local database for the directory. Never point the demo seed at this URL.
import 'dotenv/config'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'
const [action, file] = process.argv.slice(2)
const lab = process.env.ROSTER_LAB === 'true'
const url = new URL(process.env.DATABASE_URL)
if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/skillroute' || url.search)
  throw Error('Use a configuração local padrão.')
url.pathname = lab ? '/skillroute_lab' : '/skillroute_cyber'
const port = lab ? '3210' : '3200'
const commands = {
  secure: ['scripts/directory-https.mjs'],
  photos: ['--import', 'tsx', 'prisma/photos.ts', file],
  migrate: ['prisma/deploy-wasm.mjs'],
  preview: ['--import', 'tsx', 'prisma/roster.ts', 'preview', file],
  apply: ['--import', 'tsx', 'prisma/roster.ts', 'apply', file],
  start: ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port],
}
if (!Object.hasOwn(commands, action) || commands[action].includes(undefined))
  throw Error('Use migrate, preview <CSV>, apply <CSV>, photos <ZIP>, secure ou start.')
if (lab && action === 'secure') throw Error('Acesso VPN indisponível no laboratório.')
if (lab && file && resolve(file) !== resolve('tests/fixtures/directory.csv'))
  throw Error('Use somente a amostra fictícia tests/fixtures/directory.csv no laboratório.')
const proc = spawn(process.execPath, commands[action], {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: url.toString(),
    APP_MODE: 'read-only',
    DIRECTORY_MODE: 'true',
    DEMO_DATA: String(lab),
    AI_ENABLED: 'false',
    TEAMS_ENABLED: 'false',
    APP_BASE_URL: 'http://127.0.0.1:' + port,
  },
})
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => proc.kill(sig))
proc.on('exit', (code) => (process.exitCode = code ?? 1))

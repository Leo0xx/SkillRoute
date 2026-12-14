// Os dois listeners pertencem ao mesmo processo. Não encaminhar para um serviço preexistente.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { localHost, secureVpnServer } from './vpn.mjs'
import { loadCredentials } from './vpn-setup.mjs'

if (
  process.env.APP_MODE !== 'read-only' ||
  process.env.DEMO_DATA !== 'false' ||
  process.env.DIRECTORY_MODE !== 'true' ||
  process.env.AI_ENABLED !== 'false' ||
  process.env.TEAMS_ENABLED !== 'false' ||
  new URL(process.env.DATABASE_URL).pathname !== '/skillroute_cyber'
)
  throw Error('Inicie com npm run cyber -- secure.')

const credentials = loadCredentials()
localHost(credentials.host)
const gateway = secureVpnServer(credentials.host, credentials.network, credentials)
process.env.NODE_ENV = 'production'
const { default: next } = await import('next')
const app = next({ dev: false, hostname: '127.0.0.1', port: 3200 })
await app.prepare()
const directory = createServer(app.getRequestHandler())
async function listen(server, address) {
  server.listen(3200, address)
  await once(server, 'listening')
}
try {
  await listen(directory, '127.0.0.1')
  await listen(gateway, credentials.host)
  console.log('Diretório em https://' + credentials.host + ':3200 · certificado de cliente obrigatório')
} catch (error) {
  directory.close()
  throw error
}

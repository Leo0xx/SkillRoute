import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { vpnServer } from '../scripts/vpn.mjs'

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
    await new Promise((resolve, reject) => service.once('error', reject).listen(
      service === backend ? 3200 : 0, '127.0.0.1', resolve))
    t.after(() => service.close())
  }
  const url = 'http://127.0.0.1:' + proxy.address().port
  const headers = { host: host + ':3200', 'x-forwarded-for': client, connection: 'close' }
  const call = async (path, method = 'GET', origin) => {
    const { request } = await import('node:http')
    return new Promise((resolve, reject) => {
      request(url + path, { method, headers: origin ? { ...headers, origin } : headers }, async res => {
        let body = ''
        for await (const chunk of res) body += chunk
        resolve([res.statusCode, body])
      }).on('error', reject).end(method === 'POST' ? '{}' : undefined)
    })
  }
  assert.equal((await call('/api/data'))[0], 403)
  proxy.prependListener('connection', socket => Object.defineProperty(socket, 'remoteAddress', { value: client }))
  assert.deepEqual(await call('/api/data'), [200, '/api/data'])
  const origin = 'http://' + headers.host
  assert.equal((await call('/api/import', 'POST', origin))[0], 405)
  assert.equal((await call('/api/assistant', 'POST', 'http://other'))[0], 403)
  assert.deepEqual(await call('/api/assistant', 'POST', origin), [200, 'http://127.0.0.1:3200'])
})

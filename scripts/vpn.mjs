// Proxy HTTP para um único cliente em VPN privada. Execute com Node 24.
import { createServer, request } from 'node:http'
import { isIPv4 } from 'node:net'
import { networkInterfaces } from 'node:os'

function privateIP(ip) {
  return isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
}

export function vpnServer(host, client) {
  if (!privateIP(host) || !privateIP(client) || host === client)
    throw Error('Informe dois IPv4 privados distintos, servidor e cliente VPN.')
  const authority = host + ':3200'
  return createServer({ requestTimeout: 15000 }, (req, res) => {
    const reject = (status) => {
      res.writeHead(status, { connection: 'close' })
      res.end()
    }
    const origin = req.headers.origin
    if (req.socket.remoteAddress !== client || req.headers.host !== authority ||
        (origin !== undefined && origin !== 'http://' + authority) ||
        !/^\/(?![\/\\])/.test(req.url)) return reject(403)

    const post = req.method === 'POST'
    if (post ? req.url !== '/api/assistant' || !origin : !['GET', 'HEAD'].includes(req.method))
      return reject(405)
    const length = req.headers['content-length']
    if (req.headers['transfer-encoding'] || (post ? !length || Number(length) > 12000 : Number(length || 0)))
      return reject(413)

    const headers = { host: '127.0.0.1:3200' }
    for (const key of ['accept', 'accept-encoding', 'content-type', 'content-length', 'rsc',
      'next-router-state-tree', 'next-router-prefetch', 'next-url']) {
      if (req.headers[key] !== undefined) headers[key] = req.headers[key]
    }
    if (origin) headers.origin = 'http://127.0.0.1:3200'
    const upstream = request({
      host: '127.0.0.1', port: 3200, method: req.method, path: req.url, headers,
    }, (reply) => {
      delete reply.headers.connection
      delete reply.headers['keep-alive']
      res.writeHead(reply.statusCode, reply.headers)
      reply.on('error', () => res.destroy())
      reply.pipe(res)
    })
    upstream.setTimeout(30000, () => upstream.destroy())
    upstream.on('error', () => res.headersSent ? res.destroy() : reject(502))
    res.on('close', () => upstream.destroy())
    req.pipe(upstream)
  })
}

if (import.meta.main) {
  const [host, client] = process.argv.slice(2)
  const server = vpnServer(host, client)
  if (!Object.values(networkInterfaces()).flat().some((nic) => nic.address === host))
    throw Error('O IP do servidor precisa pertencer a uma interface local.')
  server.listen(3200, host, () => console.log('Diretório em http://' + host + ':3200 para ' + client))
}

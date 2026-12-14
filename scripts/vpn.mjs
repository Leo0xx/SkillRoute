// O modo de compatibilidade exige IP fixo. Redes variáveis exigem mTLS.
import { createServer as createSecureServer } from 'node:https'
import { X509Certificate } from 'node:crypto'
import { createServer, request } from 'node:http'
import { isIPv4, BlockList } from 'node:net'
import { networkInterfaces } from 'node:os'

function privateIP(ip) {
  return isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
}

export function localHost(host) {
  if (
    !privateIP(host) ||
    !Object.values(networkInterfaces())
      .flat()
      .some((nic) => nic.address === host)
  )
    throw Error('O IPv4 privado do servidor precisa pertencer a uma interface local.')
}

export function vpnNetwork(host, network) {
  const [first, last, ...rest] = (network || '').split('-')
  const prefix = first.slice(0, first.lastIndexOf('.') + 1)
  const end = /^[0-9]{1,3}$/.test(last) ? prefix + last : last
  if (
    !privateIP(host) ||
    !privateIP(first) ||
    !privateIP(end) ||
    !end.startsWith(prefix) ||
    rest.length ||
    Number(first.slice(prefix.length)) > Number(end.slice(prefix.length))
  )
    throw Error('Use IPv4 privado do servidor e intervalo fechado da VPN, por exemplo 10.0.0.100-200.')
  const allowed = new BlockList()
  allowed.addRange(first, end)
  return (ip) => isIPv4(ip) && ip !== host && allowed.check(ip)
}

export function secureVpnServer(host, network, credentials) {
  const allowed = vpnNetwork(host, network)
  const { key, cert, ca, fingerprint } = credentials
  if (
    !new X509Certificate(cert).checkIP(host) ||
    !ca ||
    !key ||
    !/^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/.test(fingerprint)
  )
    throw Error('Certificados incompatíveis com a configuração.')
  return createSecureServer(
    {
      key,
      cert,
      ca,
      minVersion: 'TLSv1.2',
      requestCert: true,
      rejectUnauthorized: true,
      requestTimeout: 15000,
      handshakeTimeout: 10000,
    },
    forward(
      host,
      'https',
      (socket) =>
        allowed(socket.remoteAddress) &&
        socket.authorized &&
        socket.getPeerCertificate()?.fingerprint256 === fingerprint,
    ),
  )
}

export function vpnServer(host, client) {
  if (!privateIP(host) || !privateIP(client) || host === client)
    throw Error('Informe dois IPv4 privados distintos, servidor e cliente VPN.')
  return createServer(
    { requestTimeout: 15000 },
    forward(host, 'http', (socket) => socket.remoteAddress === client),
  )
}

function forward(host, protocol, allowed) {
  const authority = host + ':3200'
  return (req, res) => {
    const reject = (status) => {
      res.writeHead(status, { connection: 'close' })
      res.end()
    }
    const origin = req.headers.origin
    if (
      !allowed(req.socket) ||
      req.headers.host !== authority ||
      (origin !== undefined && origin !== protocol + '://' + authority) ||
      !/^\/(?![\/\\])/.test(req.url)
    )
      return reject(403)

    const post = req.method === 'POST'
    if (post ? req.url !== '/api/assistant' || !origin : !['GET', 'HEAD'].includes(req.method))
      return reject(405)
    const length = req.headers['content-length']
    if (
      req.headers['transfer-encoding'] ||
      (post ? !length || Number(length) > 12000 : Number(length || 0))
    )
      return reject(413)

    const headers = { host: '127.0.0.1:3200' }
    for (const key of [
      'accept',
      'accept-encoding',
      'content-type',
      'content-length',
      'rsc',
      'next-router-state-tree',
      'next-router-prefetch',
      'next-url',
    ]) {
      if (req.headers[key] !== undefined) headers[key] = req.headers[key]
    }
    if (origin) headers.origin = 'http://127.0.0.1:3200'
    const upstream = request(
      {
        host: '127.0.0.1',
        port: 3200,
        method: req.method,
        path: req.url,
        headers,
      },
      (reply) => {
        delete reply.headers.connection
        delete reply.headers['keep-alive']
        res.writeHead(reply.statusCode, reply.headers)
        reply.on('error', () => res.destroy())
        reply.pipe(res)
      },
    )
    upstream.setTimeout(30000, () => upstream.destroy())
    upstream.on('error', () => (res.headersSent ? res.destroy() : reject(502)))
    res.on('close', () => upstream.destroy())
    req.pipe(upstream)
  }
}

if (import.meta.main) {
  const [host, client] = process.argv.slice(2)
  const server = vpnServer(host, client)
  localHost(host)
  server.listen(3200, host, () => console.log('Diretório em http://' + host + ':3200 para ' + client))
}

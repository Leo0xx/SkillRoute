import { NextResponse } from 'next/server'
export const demo = () => process.env.DEMO_DATA === 'true'
export function writable(req: Request) {
  const base = process.env.APP_BASE_URL
  return (
    process.env.APP_MODE === 'development' &&
    demo() &&
    !!base &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base) &&
    req.headers.get('host') === new URL(base).host
  )
}
const requests = new Map<string, { time: number; n: number }>()
export function guard(req: Request, write = false, maxBytes = 12000) {
  if (write && !writable(req)) return fail('Modo somente leitura.', 403)
  if (
    req.headers.get('origin') !== process.env.APP_BASE_URL ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return fail('Origem ou formato inválido.', 403)
  if (Number(req.headers.get('content-length') ?? Infinity) > maxBytes)
    return fail('Conteúdo muito grande.', 413)
  const key = write ? 'write' : 'search'
  const limit = requests.get(key)
  if (!limit || Date.now() - limit.time > 60000) requests.set(key, { n: 1, time: Date.now() })
  else if (++limit.n > 90) return fail('Muitas operações. Aguarde um minuto.', 429)
}
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status })
export const ok = (value: unknown) =>
  NextResponse.json(value, { headers: { 'Cache-Control': 'no-store' } })
export const directoryPhotos = () =>
  process.env.DIRECTORY_MODE === 'true' &&
  process.env.DEMO_DATA === 'false' &&
  process.env.APP_MODE === 'read-only'

export function buildTeamsChatUrl(upn: string, message: string, tenant?: string) {
  if (
    !/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(upn) ||
    !message.trim() ||
    message.length > 800 ||
    (tenant && !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(tenant))
  )
    return null
  const domain = upn.split('@')[1]
  if (/(^|\.)example\.(org|net|com)$|\.(example|invalid|test|localhost)$/i.test(domain)) return null
  const url = new URL('https://teams.microsoft.com/l/chat/0/0')
  url.searchParams.set('users', upn)
  url.searchParams.set('message', message)
  if (tenant) url.searchParams.set('tenantId', tenant)
  return url.toString()
}

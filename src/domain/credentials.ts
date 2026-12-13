import { day } from './metrics'
type Credential = { active: boolean; validated: boolean; issuedAt: string; expiresAt: string | null }
const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
export const today = (now = Date.now()) => calendar.format(now)
export function credentialState(c: Credential, now = Date.now()) {
  const reference = today(now)
  if (!c.active) return 'Arquivada'
  if (c.expiresAt && c.expiresAt.slice(0, 10) < reference) return 'Expirada'
  if (!c.validated || c.issuedAt.slice(0, 10) > reference) return 'Aguardando validação'
  if (!c.expiresAt) return 'Sem vencimento'
  const gap = (Date.parse(c.expiresAt.slice(0, 10)) - Date.parse(reference)) / day
  return gap <= 30 ? 'Próxima do vencimento' : 'Ativa'
}
export function currentCredential(c: Credential, now = Date.now()) {
  const state = credentialState(c, now)
  return state === 'Ativa' || state === 'Próxima do vencimento' || state === 'Sem vencimento'
}

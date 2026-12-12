export const levels = ['Sem conhecimento', 'Básico', 'Assistido', 'Autônomo', 'Especialista']
export const statuses = {
  self: 'Autodeclarada',
  pending: 'Aguardando validação',
  validated: 'Validada',
  rejected: 'Rejeitada',
  review: 'Necessita revisão',
}
export const day = 86400000
type Evaluation = { level: number; status: string; reviewAt: string | Date }
export function eligible(a: Evaluation, min = 3, now = Date.now()) {
  return a.level >= min && a.status === 'validated' && new Date(a.reviewAt).getTime() > now
}
export function coverage(rows: { target: number; required: boolean; count: number }[]) {
  const required = rows.filter((r) => r.required)
  return required.length
    ? Math.round((100 * required.filter((r) => r.count >= r.target).length) / required.length)
    : null
}
export function risk(count: number, target: number) {
  return !count ? 'Sem cobertura' : count >= target ? 'Adequada' : count === 1 ? 'Crítica' : 'Atenção'
}
export function norm(str: string) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}
export const date = (v: string) =>
  new Date(v).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
export const number = (n: number) => n.toLocaleString('pt-BR')
export const pct = (n: number | null) => (n == null ? 'Não configurado' : n + '%')

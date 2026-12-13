import type { Item, Model } from '../domain/project'
import { norm } from '../domain/metrics'

export const normalize = (s: string) =>
  norm(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

// Strip only whole catalogue and activity phrases. Avoid treating an unknown requirement
// as a request for every product sold by the one brand that happened to match.
const requestTerms = new Set(
  (
    'a o as os de da das do dos na no nas nos ao aos para sobre em com e ou por pelo pela que qual quais quem ' +
    'como onde um uma uns umas se meu minha nosso nossa este esta esse essa isso eu me voce voces ele ela ' +
    'pode podem poderia poderiam sabe sabem saiba faz fazem fazer consegue conseguem consiga realizar realiza ' +
    'realizam conduzir conduza conduz executar executa dar ajudar ajuda auxiliar participar indicar indique ' +
    'preciso precisamos necessito quero gostaria saber buscar busco procuro encontro encontrar ' +
    'encontre listar liste mostrar mostre ver ha existe existem algum alguma alguem temos tem tenham tenha ' +
    'possui possuem conhece conhecem conheca conhecimento dominio experiencia entende entendem ' +
    'tecnico tecnica tecnicos tecnicas analista analistas profissional profissionais pessoa pessoas ' +
    'especialista especialistas autonomo autonomos nivel minimo 3 4 equipe time colaborador colaboradores ' +
    'validado validada validados validadas avaliacao avaliacoes competencia competencias ' +
    'atende atendem atendido atendida atender atendimento responsavel responsaveis cuida cuidam ' +
    'associado associados vinculados vinculado vinculos fabricante fabricantes marca marcas produto produtos ' +
    'modulo modulos solucao solucoes tecnologia tecnologias ferramenta plataforma projeto cliente ' +
    'demanda baixa cobertura lacunas sem estao sao continua ficou tambem ' +
    'agora hoje atualmente favor obrigado obrigada bom dia boa tarde noite ola somente so mais'
  ).split(' '),
)

export function remainingTerms(
  m: Model,
  query: string,
  candidates: Item[],
  phrases: Record<string, string[]>,
) {
  const terms = [
    ...candidates.flatMap((n) => [n.name, ...n.aliases]),
    ...m.types.flatMap((t) => [t.name, ...(phrases[t.name] ?? [])]),
  ]
    .map(normalize)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  let rest = ' ' + normalize(query) + ' '
  for (const term of terms) rest = rest.replaceAll(' ' + term + ' ', ' ')
  return rest.split(' ').filter((word) => word && !requestTerms.has(word))
}

export type Suggestion = { vendor: number; question: string }
export type Clarification = { error: string; suggestions?: Suggestion[] }

// Every option is itself an explicit query. It goes through the usual server-side
// interpretation and eligibility checks, including the current filters, when clicked.
export function choices(m: Model, nodes: Item[], types: number[], question: string, min = 3) {
  const q = normalize(question)
  const task = types
    .map((id) => m.types.find((t) => t.id === id)?.name)
    .filter(Boolean)
    .join(' e ')
  const specialist = min === 4 || /\bespecialistas?\b|nivel 4/.test(q)
  const prompt = /sem tecnic|sem responsave/.test(q)
    ? 'Sem técnico em '
    : /lacunas|baixa cobertura|sem cobertura/.test(q)
      ? 'Lacunas de '
      : (specialist ? 'Especialista em ' : '') +
        (task ? task + ' de ' : specialist ? '' : 'Quem atende ')
  return nodes
    .slice(0, 6)
    .map((node) => {
      const path = m.path(node.id)
      return { vendor: path[0].id, question: prompt + path.map((n) => n.name).join(' ') + '?' }
    })
    .filter((s) => s.question.length <= 500)
}

export function productsFor(m: Model, vendor: Item, types: number[], question: string, min = 3) {
  return choices(
    m,
    m.products.filter((p) => p.parentId === vendor.id),
    types,
    question,
    min,
  )
}

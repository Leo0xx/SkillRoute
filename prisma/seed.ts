import { seedVendors } from './vendors'
import 'dotenv/config'
import { db } from '../src/server/db'
import { snapshot } from '../src/server/repository'
import { day, norm } from '../src/domain/metrics'
import type { Status } from '../src/generated/client/client'

const catalogue: [string, string[], number][] = [
  ['SentinelOne', ['AI Security', 'EDR/XDR', 'AI SIEM', 'Identity Security', 'Cloud Security'], 0.92],
  ['Picus Security', ['Security Control Validation', 'Attack Path Validation'], 0.85],
  [
    'Delinea',
    [
      'Endpoint Privilege Management',
      'Secret Server',
      'Privileged Remote Access',
      'Privilege Control for Servers',
      'Identity Security',
    ],
    0.65,
  ],
  ['Cato Networks', ['Cato SASE Cloud', 'SD-WAN'], 0.55],
  ['Nutanix', ['Cloud Infrastructure', 'Cloud Manager'], 0.76],
  ['Veeam', ['Backup & Replication', 'Veeam ONE'], 0.88],
  ['F5', ['BIG-IP'], 0.75],
  ['Lenovo', ['ThinkSystem'], 0.52],
  ['Zadara', ['zStorage'], 0.3],
  ['Parallels', ['RAS'], 0.65],
  ['ExaGrid', ['Tiered Backup Storage'], 0],
]
const activities = [
  'Apresentação técnica',
  'Demonstração',
  'Prova de conceito',
  'Implementação',
  'Troubleshooting',
  'Suporte técnico',
  'Análise de termo de referência',
  'Conhecimento conceitual',
  'Apresentação comercial',
  'Dimensionamento',
  'Licenciamento',
  'Arquitetura de soluções',
  'Integrações',
  'Elaboração de proposta técnica',
  'Treinamento',
  'Consultoria',
]
const names = [
  'Mariana Ribeiro',
  'Rafael Costa',
  'Lucas Martins',
  'Isabela Lopes',
  'Felipe Souza',
  'Camila Dias',
  'André Rocha',
  'Juliana Freitas',
  'Thiago Vieira',
  'Ana Ferreira',
  'Bruno Santos',
  'Sofia Lima',
  'Gabriel Alves',
  'Amanda Cruz',
  'Diego Pires',
  'Beatriz Silva',
  'Henrique Nunes',
  'Renata Melo',
  'Pedro Oliveira',
  'Larissa Castro',
  'Caio Neves',
  'Bianca Reis',
  'Vinícius Mendes',
  'Clara Gomes',
  'Eduardo Fonseca',
]
const at = (days: number) => new Date(Date.now() + days * day)
let state = 4711
const random = () => (state = (state * 16807) % 2147483647) / 2147483647
async function seed() {
  if (process.env.DEMO_DATA !== 'true' || process.env.APP_MODE !== 'development')
    throw Error('Seed exige ambiente local demonstrativo.')
  await db.$transaction(
    async (tx) => {
      if ((await tx.department.count()) || (await tx.catalog.count()) || (await tx.skillType.count())) {
        console.log('Base já contém dados. Nada alterado.')
        return
      }
      const deps = []
      for (const name of ['Pré-vendas', 'Serviços Profissionais', 'Suporte Técnico'])
        deps.push(await tx.department.create({ data: { name } }))
      const teams: { id: number }[] = []
      for (const [i, name] of [
        'Cybersecurity Pre-Sales',
        'Infrastructure Pre-Sales',
        'Professional Services',
        'Technical Support',
      ].entries())
        teams.push(await tx.team.create({ data: { name, departmentId: deps[[0, 0, 1, 2][i]].id } }))
      const people = await tx.employee.createManyAndReturn({
        data: names.map((name, i) => {
          const team = i < 8 ? 0 : i < 15 ? 1 : i < 20 ? 2 : 3
          const email = norm(name).replace(' ', '.') + '@example.com'
          return {
            name,
            role: [
              'Especialista em cibersegurança',
              'Arquiteto de infraestrutura',
              'Consultor de soluções',
              'Analista de suporte',
            ][team],
            teamId: teams[team].id,
            email,
            upn: email,
            active: i < 24,
            createdAt: at(-340 + i * 8),
          }
        }),
      })
      const types = await tx.skillType.createManyAndReturn({
        data: activities.map((name) => ({ name })),
      })
      const evaluations = []
      for (const [vi, [name, products, share]] of catalogue.entries()) {
        const vendor = await tx.catalog.create({
          data: {
            kind: 'vendor',
            name,
            description: [
              'Segurança de endpoints, identidades e nuvem',
              'Validação de controles de segurança',
              'Gestão de acessos privilegiados',
              'Conectividade e segurança de redes',
              'Infraestrutura de nuvem híbrida',
              'Proteção e recuperação de dados',
              'Disponibilidade de aplicações',
              'Servidores e infraestrutura',
              'Armazenamento em nuvem',
              'Virtualização de aplicações',
              'Armazenamento de backup',
            ][vi],
            aliases: vi === 1 ? ['Picus'] : [],
          },
        })
        const total = products.length * 7
        const order = Array.from({ length: total }, (_, i) => i)
        for (let i = total - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1))
          ;[order[i], order[j]] = [order[j], order[i]]
        }
        for (const [pi, product] of products.entries()) {
          const item = await tx.catalog.create({
            data: {
              kind: 'product',
              parentId: vendor.id,
              name: product,
              aliases:
                product === 'EDR/XDR'
                  ? ['Endpoint Security', 'EDR', 'XDR']
                  : product === 'Endpoint Privilege Management'
                    ? ['EPM']
                    : product === 'AI SIEM'
                      ? ['Singularity AI SIEM']
                      : [],
            },
          })
          if (!pi && vi === 0)
            await tx.catalog.create({
              data: { name: 'Proteção de aplicações', kind: 'module', parentId: item.id },
            })
          if (!pi)
            for (let k = 0; k < 3; k++)
              await tx.credential.create({
                data: {
                  employeeId: people[(vi * 3 + k) % 24].id,
                  catalogId: item.id,
                  name: product + ' • Formação ' + (k + 1),
                  issuedAt: at(-240),
                  expiresAt: k === 2 ? null : at((vi % 3 === 1 ? 15 : 130) - k * 160),
                },
              })
          for (let ti = 0; ti < 7; ti++) {
            const skill = await tx.competency.create({
              data: { catalogId: item.id, typeId: types[ti].id },
            })
            const ok = order[pi * 7 + ti] < Math.round(share * total)
            const n =
              vi === 0 && pi === 0 && ti === 0
                ? 4
                : (vi === 2 && pi === 0 && ti === 3) || !share
                  ? 0
                  : ok
                    ? 3 + Math.floor(random() * 4)
                    : Math.floor(random() * 3)
            const start = vi === 0 && pi === 0 ? 0 : (vi * 2 + pi + ti) % 24
            for (let i = 0; i < 10; i++) {
              const pos = (start + i) % 24
              const employeeId = people[pos].id
              const level =
                i < n ? (i === 0 || random() < 0.33 ? 4 : 3) : i === n ? 2 : Math.floor(random() * 4)
              const status: Status =
                i <= n ? 'validated' : level > 2 ? 'pending' : random() < 0.74 ? 'validated' : 'self'
              const updatedAt = at(-Math.floor(random() * 120) - 1)
              evaluations.push({
                employeeId,
                competencyId: skill.id,
                level,
                status,
                updatedAt,
                assessedAt: updatedAt,
                reviewAt: at(i === 9 ? -4 : 240),
              })
            }
          }
        }
      }
      const general = await tx.catalog.create({ data: { name: 'Active Directory', kind: 'area' } })
      await tx.competency.create({
        data: { catalogId: general.id, typeId: types[7].id, required: false },
      })
      await tx.assessment.createMany({ data: evaluations })
      const grades = await tx.assessment.findMany()
      await tx.revision.createMany({
        data: grades.map((a) => ({
          assessmentId: a.id,
          level: a.level,
          status: a.status,
          date: a.updatedAt,
          reviewAt: a.reviewAt,
          source: 'Demonstração',
          notes: '',
          evidence: '',
        })),
      })
      await tx.activity.createMany({
        data: grades
          .sort((a, b) => +a.updatedAt - +b.updatedAt)
          .slice(-20)
          .map((a) => ({
            action: 'Avaliação registrada',
            source: 'Demonstração',
            entity: 'assessment',
            entityId: a.id,
            date: a.updatedAt,
          })),
      })
      // Série ilustrativa separada da foto calculada no instante da carga.
      for (let i = 0; i < 15; i++)
        await tx.snapshot.create({
          data: {
            date: at(-105 + i * 7),
            employees: 15 + Math.round(i * 0.6),
            assessments: 800 + 45 * i,
            validated: 650 + 29 * i + Math.round(random() * 100),
            coverage: 43 + i * 1.6 + Math.round(random() * 10),
            critical: 49 - i + Math.round(random() * 10),
          },
        })
      await seedVendors(tx)
      await snapshot(tx)
    },
    { timeout: 60000 },
  )
}
seed().finally(() => db.$disconnect())

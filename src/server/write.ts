import { today } from '../domain/credentials'
import { brands } from '../domain/vendors'
import { z } from 'zod'
import { db } from './db'
import { snapshot } from './repository'
import { day, statuses, levels } from '../domain/metrics'
const id = z.number().int().positive().max(2147483647)
const name = z.string().trim().min(2).max(110)
const address = z.email().max(160).toLowerCase()
const base = { id: id.optional(), name, active: z.boolean() }
const named = z.object(base)
const command = z.discriminatedUnion('entity', [
  named.extend({ entity: z.literal('department') }),
  named.extend({ entity: z.literal('team'), departmentId: id }),
  named.extend({
    entity: z.literal('employee'),
    teamId: id,
    email: address.nullable(),
    upn: address.nullable(),
    role: name,
  }),
  named.extend({
    entity: z.literal('catalog'),
    parentId: id.nullable(),
    kind: z.enum(['vendor', 'product', 'module', 'area']),
    logoKey: z
      .string()
      .refine((key) => key === 'none' || brands.some((b) => b.file === key))
      .nullish(),
    aliases: z.array(name).max(12),
    description: z.string().max(400),
  }),
  named.extend({ entity: z.literal('type') }),
  z.object({
    entity: z.literal('skill'),
    id: id.optional(),
    catalogId: id,
    typeId: id,
    target: id.max(100),
    reviewDays: id.max(3650),
    required: z.boolean(),
    active: z.boolean(),
  }),
  z.object({
    entity: z.literal('assessment'),
    employeeId: id,
    competencyId: id,
    level: z.number().int().min(0).max(4),
    status: z.enum(Object.keys(statuses) as [keyof typeof statuses]),
    notes: z.string().max(800).optional(),
    evidence: z.string().max(400).optional(),
    previous: z.iso.datetime().nullable(),
  }),
  named.extend({
    entity: z.literal('credential'),
    employeeId: id,
    catalogId: id,
    issuedAt: z.iso.date(),
    expiresAt: z.iso.date().nullable(),
    identifier: z.string().trim().max(120).nullish(),
    evidence: z.string().trim().max(600).nullish(),
    verificationUrl: z
      .url({ protocol: /^https$/ })
      .max(500)
      .refine((v) => {
        if (!URL.canParse(v)) return false
        const url = new URL(v)
        return !url.username && !url.password
      })
      .nullish(),
    validated: z.boolean().default(false),
    previous: z.iso.datetime().nullish(),
  }),
])
const source = 'Administração local'
export function gradeAction(updated: boolean, level: number, status: keyof typeof statuses) {
  return (
    'Avaliação ' +
    (updated ? 'atualizada' : 'registrada') +
    ' · ' +
    levels[level] +
    ' · ' +
    statuses[status]
  )
}
export const nextReview = (days: number, now = Date.now()) => new Date(now + days * day)
export class Invalid extends Error {}
export async function write(input: unknown) {
  const parsed = command.safeParse(input)
  if (!parsed.success) throw new Invalid('Confira os campos obrigatórios, limites e formatos.')
  const c = parsed.data
  return db.$transaction(
    async (tx) => {
      let result: { id: number }
      let action = ''
      if (c.entity === 'assessment') {
        const { employeeId, competencyId, level, status, notes, evidence } = c
        const pair = { employeeId, competencyId }
        const prev = await tx.assessment.findUnique({ where: { employeeId_competencyId: pair } })
        if ((prev?.updatedAt.toISOString() ?? null) !== c.previous)
          throw new Invalid('Registro alterado em outra janela. Recarregue a página.')
        const skill = await tx.competency.findUniqueOrThrow({
          where: { id: competencyId, active: true },
        })
        await tx.employee.findUniqueOrThrow({ where: { id: employeeId, active: true } })
        const values = {
          level,
          status,
          notes: notes ?? prev?.notes ?? '',
          evidence: evidence ?? prev?.evidence ?? '',
          reviewAt: nextReview(skill.reviewDays),
        }
        result = await tx.assessment.upsert({
          where: { employeeId_competencyId: pair },
          create: { ...pair, ...values },
          update: { ...values, assessedAt: new Date() },
        })
        await tx.revision.create({ data: { ...values, assessmentId: result.id, source } })
        action = gradeAction(!!prev, level, status)
      } else {
        const { entity, id, ...fields } = c
        const where = { id }
        action =
          (id ? 'Atualização' : 'Cadastro') + ' · ' + ('name' in fields ? fields.name : 'Competência')
        switch (entity) {
          case 'department':
            result = id
              ? await tx.department.update({ where, data: { name: c.name, active: c.active } })
              : await tx.department.create({ data: { name: c.name, active: c.active } })
            break
          case 'type':
            result = id
              ? await tx.skillType.update({ where, data: { name: c.name, active: c.active } })
              : await tx.skillType.create({ data: { name: c.name, active: c.active } })
            break
          case 'team': {
            const { name, active, departmentId } = c
            const data = { name, active, departmentId }
            result = id ? await tx.team.update({ where, data }) : await tx.team.create({ data })
            break
          }
          case 'employee': {
            const { name, active, role, teamId, email, upn } = c
            const data = { name, active, role, teamId, email, upn }
            result = id ? await tx.employee.update({ where, data }) : await tx.employee.create({ data })
            break
          }
          case 'catalog': {
            const { kind, name, active, aliases, parentId, description } = c
            if (id) {
              const old = await tx.catalog.findUniqueOrThrow({ where })
              if (old.kind !== kind || old.parentId !== parentId)
                throw new Invalid('A hierarquia de um item existente não pode ser alterada.')
            }
            const parent = parentId
              ? await tx.catalog.findUniqueOrThrow({ where: { id: parentId } })
              : null
            if (
              kind === 'product'
                ? parent?.kind !== 'vendor'
                : kind === 'module'
                  ? !parent || !['product', 'module'].includes(parent.kind)
                  : !!parent
            )
              throw new Invalid('Selecione o item superior correto.')
            if (kind !== 'vendor' && c.logoKey) throw new Invalid('O logo pertence ao fabricante.')
            const data = { name, active, kind, parentId, aliases, description, logoKey: c.logoKey }
            result = id ? await tx.catalog.update({ where, data }) : await tx.catalog.create({ data })
            break
          }
          case 'skill': {
            const { typeId, catalogId, active, target, reviewDays, required } = c
            const data = { typeId, catalogId, active, target, reviewDays, required }
            if (id) {
              const old = await tx.competency.findUniqueOrThrow({ where })
              if (old.catalogId !== catalogId || old.typeId !== typeId)
                throw new Invalid('Crie outra competência para mudar o vínculo.')
            }
            result = id
              ? await tx.competency.update({ where, data })
              : await tx.competency.create({ data })
            break
          }
          case 'credential': {
            const { name, active, catalogId, employeeId, issuedAt, expiresAt } = c
            if (issuedAt > today()) throw new Invalid('A emissão não pode estar no futuro.')
            if (expiresAt && expiresAt < issuedAt)
              throw new Invalid('A validade não pode ser anterior à emissão.')
            const prior = id ? await tx.credential.findUniqueOrThrow({ where }) : null
            if (prior && prior.updatedAt.toISOString() !== c.previous)
              throw new Invalid('Certificação alterada. Recarregue a página.')
            if (prior && (prior.employeeId !== employeeId || prior.catalogId !== catalogId))
              throw new Invalid('Cadastre outra certificação para mudar a pessoa ou o item.')
            if (active) {
              const owner = await tx.employee.findFirst({
                where: {
                  id: employeeId,
                  active: true,
                  team: { active: true, department: { active: true } },
                },
              })
              let node: number | null = catalogId
              while (node !== null) {
                const item: { parentId: number | null; kind: string } | null =
                  await tx.catalog.findFirst({
                    where: { id: node, active: true, inScope: true },
                    select: { parentId: true, kind: true },
                  })
                if (!item || item.kind === 'area')
                  throw new Invalid('Escolha um fabricante, produto ou módulo ativo.')
                node = item.parentId
              }
              if (!owner) throw new Invalid('Selecione uma pessoa ativa.')
            }
            action =
              (!active
                ? 'Arquivamento'
                : prior && !prior.active
                  ? 'Reativação'
                  : !prior
                    ? 'Cadastro'
                    : prior.validated !== c.validated
                      ? 'Alteração da validação'
                      : 'Atualização') +
              ' · ' +
              name +
              ' · ' +
              (c.validated ? 'Validada' : 'Aguardando validação')
            const data = {
              name,
              active,
              catalogId,
              employeeId,
              identifier: c.identifier || null,
              verificationUrl: c.verificationUrl || null,
              evidence: c.evidence || null,
              validated: c.validated,
              issuedAt: new Date(issuedAt + 'T12:00Z'),
              expiresAt: expiresAt ? new Date(expiresAt + 'T12:00Z') : null,
            }
            result = id
              ? await tx.credential.update({ where, data })
              : await tx.credential.create({ data })
            break
          }
        }
      }
      await tx.activity.create({ data: { action, source, entity: c.entity, entityId: result.id } })
      await snapshot(tx)
      return result.id
    },
    { isolationLevel: 'Serializable', timeout: 10000 },
  )
}

import type { Prisma } from '../generated/client/client'
import type { Decision } from '../domain/assessment-import'
import { gradeAction, nextReview } from './write'

// Called after recalculating and matching the preview in the same serializable transaction.
// Group identical changes. RETURNING gives us the exact notes and evidence for each revision.
export async function saveBatch(tx: Prisma.TransactionClient, decisions: Decision[], source: string) {
  const now = new Date()
  const inserts: Prisma.AssessmentCreateManyInput[] = []
  const groups = new Map<string, { level: number; reviewAt: Date; ids: number[] }>()
  const shared = { assessedAt: now, updatedAt: now, status: 'pending' as const }
  for (const d of decisions) {
    if (d.action !== 'create' && d.action !== 'update') continue
    if (!d.employeeId || !d.competencyId || d.next == null || !d.reviewDays)
      throw Error('Decisão incompleta.')
    const level = d.next
    const reviewAt = nextReview(d.reviewDays, now.getTime())
    if (d.action === 'create') {
      inserts.push({
        ...shared,
        employeeId: d.employeeId,
        competencyId: d.competencyId,
        level,
        reviewAt,
      })
    } else {
      if (!d.assessmentId) throw Error('Avaliação ausente.')
      const key = level + '-' + d.reviewDays
      const group = groups.get(key) ?? { level, reviewAt, ids: [] }
      group.ids.push(d.assessmentId)
      groups.set(key, group)
    }
  }
  const select = { id: true, level: true, reviewAt: true, status: true, notes: true, evidence: true }
  const saved = inserts.length ? await tx.assessment.createManyAndReturn({ data: inserts, select }) : []
  if (saved.length !== inserts.length) throw Error('Inclusão incompleta.')
  for (const { level, reviewAt, ids } of groups.values()) {
    const updated = await tx.assessment.updateManyAndReturn({
      where: { id: { in: ids } },
      data: { ...shared, level, reviewAt },
      select,
    })
    if (updated.length !== ids.length) throw Error('Atualização incompleta.')
    saved.push(...updated)
  }
  await tx.revision.createMany({
    data: saved.map(({ id, ...fields }) => ({ ...fields, assessmentId: id, source, date: now })),
  })
  await tx.activity.createMany({
    data: saved.map((r, i) => ({
      entity: 'assessment',
      entityId: r.id,
      source,
      date: now,
      action: gradeAction(i >= inserts.length, r.level, r.status),
    })),
  })
}

import type { Prisma } from '../generated/client/client'
import { db } from './db'
import { coverage, eligible } from '../domain/metrics'
import { project } from '../domain/project'
export async function readCore(tx: Prisma.TransactionClient) {
  const [departments, teams, people, catalog, types, skills, assessments, credentials, assignments] =
    await Promise.all([
      tx.department.findMany({ orderBy: { id: 'asc' } }),
      tx.team.findMany({ orderBy: { id: 'asc' } }),
      tx.employee.findMany({ orderBy: { name: 'asc' } }),
      tx.catalog.findMany({ orderBy: { id: 'asc' } }),
      tx.skillType.findMany({ orderBy: { id: 'asc' } }),
      tx.competency.findMany({ orderBy: { id: 'asc' } }),
      tx.assessment.findMany({
        omit: { notes: true, evidence: true, assessedAt: true },
        orderBy: { id: 'asc' },
      }),
      tx.credential.findMany({ orderBy: { id: 'asc' } }),
      tx.vendorAssignment.findMany({
        select: { employeeId: true, vendorId: true },
        orderBy: [{ vendorId: 'asc' }, { employeeId: 'asc' }],
      }),
    ])
  return {
    directory: process.env.DIRECTORY_MODE === 'true',
    departments,
    teams,
    people,
    catalog,
    types,
    skills,
    assessments,
    credentials,
    assignments,
  }
}
export type Core = Awaited<ReturnType<typeof readCore>>
export async function snapshot(tx: Prisma.TransactionClient) {
  const core = await readCore(tx)
  const { people, rows, assessments } = project(serialize(core))
  await tx.snapshot.create({
    data: {
      employees: people.length,
      assessments: assessments.length,
      validated: assessments.filter((a) => eligible(a, 0)).length,
      coverage: coverage(rows),
      critical: rows.filter((r) => r.required && r.count < r.target && r.count <= 1).length,
    },
  })
}
export async function readAll() {
  return db.$transaction(
    async (tx) => ({
      ...(await readCore(tx)),
      events: await tx.activity.findMany({ orderBy: { id: 'desc' }, take: 12 }),
      history: await tx.snapshot.findMany({ take: 180, orderBy: { date: 'desc' } }),
    }),
    { isolationLevel: 'RepeatableRead' },
  )
}
export type Json<T> = T extends Date ? string : T extends object ? { [K in keyof T]: Json<T[K]> } : T
export function serialize<T>(data: T): Json<T> {
  return JSON.parse(JSON.stringify(data))
}
export type Data = Json<Awaited<ReturnType<typeof readAll>>> & {
  photoIds: number[]
  provider: boolean
  write: boolean
  demo: boolean
  teamsEnabled: boolean
  tenant?: string
}

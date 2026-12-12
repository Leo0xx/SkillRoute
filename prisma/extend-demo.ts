import 'dotenv/config'
import { db } from '../src/server/db'
import { seedVendors } from './vendors'
async function extend() {
  if (process.env.DEMO_DATA !== 'true' || process.env.APP_MODE !== 'development')
    throw Error('Apenas em demonstração local.')
  const count = await db.$transaction(async (tx) => {
    if (
      !(await tx.department.count()) ||
      !(await tx.activity.count({ where: { source: 'Demonstração' } }))
    )
      throw Error('Execute primeiro a carga demonstrativa.')
    return seedVendors(tx)
  })
  console.log('Novos fabricantes:', count)
}
extend().finally(() => db.$disconnect())

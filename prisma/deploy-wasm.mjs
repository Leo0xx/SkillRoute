// Alternative to prisma migrate deploy when the native Prisma distribution is unreachable.
import 'dotenv/config'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { SchemaEngine } from '@prisma/schema-engine-wasm'
import { PrismaPg } from '@prisma/adapter-pg'
import { bindMigrationAwareSqlAdapterFactory } from '@prisma/driver-adapter-utils'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw Error('Configure DATABASE_URL')
const read = (file) => readFileSync(file, 'utf8')
const schema = 'prisma/schema.prisma'
const baseDir = resolve('prisma/migrations')
const engine = await SchemaEngine.new(
  { datamodels: [[schema, read(schema)]] },
  () => {},
  bindMigrationAwareSqlAdapterFactory(new PrismaPg({ connectionString })),
)
try {
  const migrationDirectories = readdirSync(baseDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .map((path) => ({
      path,
      migrationFile: {
        path: 'migration.sql',
        content: { tag: 'ok', value: read(resolve(baseDir, path, 'migration.sql')) },
      },
    }))
  const result = await engine.applyMigrations({
    filters: { externalTables: [], externalEnums: [] },
    migrationsList: {
      baseDir,
      lockfile: { path: 'migration_lock.toml', content: read(resolve(baseDir, 'migration_lock.toml')) },
      shadowDbInitScript: '',
      migrationDirectories,
    },
  })
  console.log(result)
} finally {
  engine.free()
}

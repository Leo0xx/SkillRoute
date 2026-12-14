import { readFile, realpath, stat } from 'node:fs/promises'
import { relative, sep } from 'node:path'
import { db } from '../src/server/db'
import { matchPhotos, PhotoError, thumbnails, zipLimit } from './photo-files'

async function main() {
  const url = new URL(process.env.DATABASE_URL!)
  if (
    !['localhost', '127.0.0.1'].includes(url.hostname) ||
    url.pathname !== '/skillroute_cyber' ||
    url.search ||
    process.env.APP_MODE !== 'read-only' ||
    process.env.DEMO_DATA !== 'false' ||
    process.env.DIRECTORY_MODE !== 'true'
  )
    throw new PhotoError('Use npm run cyber -- photos apenas no diretório privado.')
  const path = await realpath(process.argv[2])
  if (!relative(process.cwd(), path).startsWith('..' + sep) || !/\.zip$/i.test(path))
    throw new PhotoError('Use um arquivo ZIP fora do repositório.')
  const info = await stat(path)
  if (!info.isFile() || info.size > zipLimit) throw new PhotoError('Use um ZIP de até 32 MiB.')
  const photos = await thumbnails(await readFile(path))
  const updated = await db.$transaction(
    async (tx) => {
      const people = await tx.employee.findMany({
        where: { active: true, team: { active: true, department: { active: true } } },
        select: { id: true, name: true, photo: { select: { webp: true } } },
      })
      const matches = matchPhotos(
        photos.map((p) => p.name),
        people,
      )
      let count = 0
      for (const [i, person] of matches.entries()) {
        if (person.photo && photos[i].webp.equals(person.photo.webp)) continue
        const employeeId = person.id
        const webp = new Uint8Array(photos[i].webp)
        await tx.employeePhoto.upsert({
          where: { employeeId },
          create: { employeeId, webp },
          update: { webp },
        })
        await tx.activity.create({
          data: {
            entity: 'employee',
            entityId: employeeId,
            source: 'Diretório local',
            action: 'Foto de perfil atualizada',
          },
        })
        count++
      }
      return count
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
  console.log('Fotos identificadas', photos.length, '· atualizadas', updated)
}
main()
  .catch((error) => {
    console.error(
      error instanceof PhotoError
        ? error.message
        : 'Falha ao importar. Confira o ZIP, o banco e as migrações.',
    )
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())

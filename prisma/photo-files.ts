import { unzipSync } from 'fflate'
import sharp from 'sharp'
import { norm } from '../src/domain/metrics'

const mb = 1024 * 1024
export const zipLimit = 32 * mb
const identity = (name: string) => norm(name).replace(/\s+/g, ' ')
export class PhotoError extends Error {}

export function matchPhotos<T extends { name: string }>(names: string[], people: T[]) {
  return names.map((name, index) => {
    const matches = people.filter((p) => identity(p.name) === identity(name))
    if (matches.length !== 1)
      throw new PhotoError('Foto ' + (index + 1) + ' sem correspondência única no diretório ativo.')
    return matches[0]
  })
}

export async function thumbnails(archive: Uint8Array) {
  if (archive.length > zipLimit) throw new PhotoError('ZIP acima de 32 MiB.')
  const names = new Map<string, string>()
  const seen = new Set<string>()
  let total = 0
  // Só lemos entradas em memória. Nenhum caminho do arquivo é gravado em disco.
  const files = unzipSync(archive, {
    filter: ({ name, originalSize }) => {
      const path = name.replaceAll('\\', '/')
      const file = path.split('/').at(-1)!
      if (!file || path.startsWith('__MACOSX/') || file.startsWith('.')) return false
      const match = /^(.+)\.(png|jpe?g|webp)$/i.exec(file)
      if (!match || !identity(match[1]))
        throw new PhotoError('Use apenas PNG, JPEG ou WebP com o nome completo.')
      const key = identity(match[1])
      if (seen.has(key)) throw new PhotoError('Há duas fotos para o mesmo nome.')
      total += originalSize
      if (originalSize > 16 * mb || total > 64 * mb || seen.size >= 100)
        throw new PhotoError('Limite de 100 fotos, 16 MiB por imagem e 64 MiB descompactados.')
      seen.add(key)
      names.set(name, match[1])
      return true
    },
  })
  if (!names.size) throw new PhotoError('Nenhuma foto encontrada no ZIP.')
  const photos = []
  for (const [path, name] of names) {
    try {
      const image = sharp(files[path], { limitInputPixels: 32_000_000, failOn: 'error' })
      const meta = await image.metadata()
      if (!['png', 'jpeg', 'webp'].includes(meta.format) || (meta.pages ?? 1) > 1) throw new Error()
      const webp = await image
        .autoOrient()
        .resize({
          width: 256,
          height: 256,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 90 })
        .toBuffer()
      photos.push({ name, webp })
    } catch {
      throw new PhotoError(
        'Foto ' + (photos.length + 1) + ' inválida, animada ou acima de 32 megapixels.',
      )
    }
  }
  return photos
}

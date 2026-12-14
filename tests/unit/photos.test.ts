import { expect, it } from 'vitest'
import { zipSync } from 'fflate'
import sharp from 'sharp'
import { thumbnails, matchPhotos } from '../../prisma/photo-files'

it('associa pelo nome completo sem depender da ordem ou dos acentos', () => {
  const people = [{ name: 'Ana Costa' }, { name: 'João Lima' }]
  expect(matchPhotos(['  JOAO   lima', 'Ana Costa'], people)).toEqual([people[1], people[0]])
  expect(() => matchPhotos(['Lima'], people)).toThrow(/única/)
  expect(() => matchPhotos(['João Lima'], [...people, { name: 'Joao Lima' }])).toThrow(/única/)
})

it('gera miniatura orientada sem metadados, sem ampliar nem recortar o arquivo', async () => {
  const image = await sharp({ create: { width: 480, height: 240, channels: 3, background: '#aa0022' } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer()
  const small = await sharp({ create: { width: 80, height: 90, channels: 3, background: '#007799' } })
    .png()
    .toBuffer()
  const [first, second] = await thumbnails(
    zipSync({ 'fotos/Ana Costa.JPG': image, '__MACOSX/._dados': image, 'João Lima.png': small }),
  )
  expect(first.name).toBe('Ana Costa')
  const meta = await sharp(first.webp).metadata()
  expect(meta).toMatchObject({ format: 'webp', width: 128, height: 256 })
  expect(meta.exif).toBeUndefined()
  expect(await sharp(second.webp).metadata()).toMatchObject({ width: 80, height: 90 })
})
it('recusa o ZIP inteiro se houver duplicatas, arquivos estranhos ou imagens inválidas', async () => {
  const bytes = new Uint8Array([1, 2, 3])
  await expect(
    thumbnails(zipSync({ 'a/Ana Costa.jpg': bytes, 'b/ána  costa.webp': bytes })),
  ).rejects.toThrow(/duas/)
  await expect(thumbnails(zipSync({ 'Ana Costa.png': bytes }))).rejects.toThrow(/inválida/)
  await expect(thumbnails(zipSync({ 'arquivo.txt': bytes }))).rejects.toThrow(/PNG/)
  await expect(thumbnails(zipSync({}))).rejects.toThrow(/Nenhuma/)
})

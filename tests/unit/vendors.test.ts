import { expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { brandFor, brands } from '../../src/domain/vendors'

it('resolve aliases explícitos e conserva a identidade ao renomear', () => {
  expect(brandFor('CATO')?.file).toBe('CATO.png')
  expect(brandFor('picus security')?.file).toBe('Picus.png')
  expect(brandFor('F5', 'none')).toBeUndefined()
  expect(brandFor('Fabricante', 'F5.png')?.name).toBe('F5')
  expect(brandFor('Fabricante', '../../outro.png')).toBeUndefined()
  expect(brandFor('Proofpoint')?.dark).toBe('Proofpoint-white.png')
  for (const b of brands)
    for (const file of [b.file, b.dark])
      if (file) expect(existsSync('public/vendors/' + file)).toBeTruthy()
})

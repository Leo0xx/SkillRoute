import { norm } from './metrics'

export type Brand = {
  name: string
  file: string
  dark?: string
  wide?: boolean
  // Compensate for transparent space inside the supplied artwork.
  scale?: number
  names?: string[]
}

export const brands: Brand[] = [
  { name: 'Aiuken', file: 'Aiuken.png' },
  { name: 'Akamai', file: 'Akamai.png', scale: 1.45 },
  { name: 'Arista Networks', names: ['Arista', 'Arista Network'], file: 'Arista.png' },
  { name: 'Cato Networks', file: 'CATO.png', names: ['CATO'] },
  { name: 'Claroty', file: 'Claroty.png' },
  { name: 'Cymulate', file: 'Cymulate.png' },
  { name: 'Delinea', file: 'Delinea.webp' },
  { name: 'ExaGrid', file: 'Exagrid.webp', wide: true, scale: 1.46 },
  { name: 'F5', file: 'F5.png' },
  { name: 'Forescout', file: 'Forescout.png', scale: 1.35 },
  { name: 'Gigamon', file: 'Gigamon.png' },
  { name: 'Hillstone Networks', file: 'Hillstone.png', names: ['Hillstone'], wide: true, scale: 1.2 },
  { name: 'Lenovo', file: 'Lenovo.png', wide: true, scale: 1.42 },
  { name: 'Netskope', file: 'Netskope.png', scale: 1.4 },
  { name: 'Nutanix', file: 'Nutanix.webp', scale: 1.08 },
  { name: 'Parallels', file: 'Parallels.webp', wide: true },
  { name: 'Picus Security', file: 'Picus.png', names: ['Picus'], wide: true },
  {
    name: 'Proofpoint',
    file: 'Proofpoint-black.png',
    dark: 'Proofpoint-white.png',
    wide: true,
    scale: 1.12,
  },
  { name: 'Riverbed', file: 'Riverbed.png', wide: true, scale: 1.2 },
  { name: 'RSA', file: 'RSA.png', wide: true, scale: 1.24 },
  { name: 'SentinelOne', file: 'SentinelOne.png', scale: 1.42 },
  { name: 'Skyhigh Security', file: 'Skyhigh.png', names: ['Skyhigh'] },
  { name: 'Thales', file: 'Thales.png' },
  { name: 'Vectra AI', file: 'Vectra.png', names: ['Vectra'], wide: true, scale: 2.48 },
  { name: 'Veeam', file: 'Veeam.png' },
  { name: 'Zadara', file: 'Zadara.webp', wide: true },
  { name: 'Zimperium', file: 'Zimperium.webp' },
]
const normalizeName = (name: string) => norm(name).replace(/[\s.-]+/g, '')
export function brandFor(name: string, logoKey?: string | null) {
  if (logoKey) return brands.find((b) => b.file === logoKey)
  return brands.find((b) =>
    [b.name, ...(b.names || [])].some((n) => normalizeName(name) === normalizeName(n)),
  )
}

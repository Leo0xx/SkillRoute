import Image from 'next/image'
import { Building2 } from 'lucide-react'
import { useState } from 'react'
import { brandFor } from '@/domain/vendors'

export function VendorMark({ node }: { node: { name: string; logoKey?: string | null } }) {
  const brand = brandFor(node.name, node.logoKey)
  const [failed, markFailed] = useState('')
  if (!brand || failed === brand.file)
    return (
      <span className="vendorMark fallback" aria-hidden="true">
        <Building2 />
      </span>
    )
  const logo = (file: string, style: string) => (
    <Image
      unoptimized
      alt=""
      className={style}
      width={128}
      height={128}
      src={'/vendors/' + file}
      onError={() => markFailed(brand.file)}
      style={{ transform: 'scale(' + (brand.scale || 1) + ')' }}
    />
  )
  return (
    <span
      aria-hidden="true"
      className={['vendorMark', brand.wide ? 'wordmark' : 'symbol'].join(' ')}
      data-vendor={brand.name}
    >
      {logo(brand.file, brand.dark ? 'logoLight' : '')}
      {brand.dark && logo(brand.dark, 'logoDark')}
    </span>
  )
}

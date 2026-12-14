import { db } from '@/server/db'
import { directoryPhotos } from '@/server/policy'

const headers = {
  'Cache-Control': 'private, no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
}
const missing = () => new Response(null, { status: 404, headers })

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!directoryPhotos() || !/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) return missing()
  try {
    const photo = await db.employeePhoto.findFirst({
      where: {
        employeeId: Number(id),
        employee: { active: true, team: { active: true, department: { active: true } } },
      },
      select: { webp: true },
    })
    if (!photo) return missing()
    return new Response(new Uint8Array(photo.webp), {
      headers: { ...headers, 'Content-Type': 'image/webp' },
    })
  } catch {
    return new Response(null, { status: 503, headers })
  }
}

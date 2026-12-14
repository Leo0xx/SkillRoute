import type { NextConfig } from 'next'
const config: NextConfig = {
  output: process.env.CONTAINER_BUILD === 'true' ? 'standalone' : undefined,
  // As miniaturas já chegam prontas. O otimizador criaria um cache público entre instâncias.
  images: { unoptimized: true },
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ['pg'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'" +
              (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'; connect-src 'self' ws:" : ''),
          },
        ],
      },
    ]
  },
}
export default config

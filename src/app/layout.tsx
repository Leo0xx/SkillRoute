import { initTheme } from './theme'
import '@fontsource-variable/inter/index.css'
import './style.css'
export const metadata = {
  title: 'SkillRoute · Inteligência de competências',
  description: 'Encontre especialistas por competência.',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initTheme }} />
      </head>
      <body>{children}</body>
    </html>
  )
}

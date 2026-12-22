import '@fontsource-variable/geist/index.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './style.css'
import './orbit.css'
export const metadata = {
  title: 'Siya — For your files.',
  description: 'Merge, resize and prepare documents privately on your device.',
  icons: { icon: '/siya.svg', apple: '/192.png' },
  appleWebApp: { capable: true, title: 'Siya', statusBarStyle: 'default' },
  manifest: '/site.webmanifest',
}
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

import '@fontsource-variable/geist/index.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './style.css'
import './orbit.css'
export const metadata = {
  title: 'Siya — For your files.',
  description: 'Merge, resize and prepare documents privately on your device.',
  icons: { icon: '/siya.svg' },
  manifest: '/site.webmanifest',
}
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

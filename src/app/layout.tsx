import 'bootstrap/dist/css/bootstrap.min.css'
import '@fontsource-variable/inter'
import '@fontsource/anton'
import './globals.css'
import type { Metadata } from 'next'
import { SessionProvider } from '@/lib/auth'
import NavBar from './NavBar'
import Footer from './components/Footer'
import { Analytics } from '@vercel/analytics/react'

export const metadata: Metadata = {
  title: 'Super Bowl Prop Sheet | PropSheet',
  description: 'Invite friends with a unique group link, make your Super Bowl picks, and track scores live. The top sheet across all groups wins $50.',
}

// Nothing here depends on who is visiting, so every page can be served from the CDN.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <NavBar />
          <main>{children}</main>
          <Footer />
          <Analytics />
        </SessionProvider>
      </body>
    </html>
  )
}

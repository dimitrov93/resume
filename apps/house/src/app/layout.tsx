import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/nunito/index.css'
import './globals.css'
import { Fresh } from '@/components/app/Fresh'
import { NoZoom } from '@/components/app/NoZoom'
import { ServiceWorker } from '@/components/app/ServiceWorker'

export const metadata: Metadata = {
  title: 'Вкъщи',
  description: 'Задачи, пазар, коли и документи за дома',
  robots: { index: false, follow: false },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Вкъщи', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#E9F0EE' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Opening.tsx marks <html> before React starts.
    <html lang="bg" suppressHydrationWarning>
      <body>
        {children}
        <Fresh />
        <NoZoom />
        <ServiceWorker />
      </body>
    </html>
  )
}

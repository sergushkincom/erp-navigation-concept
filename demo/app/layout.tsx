import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { SiteFooter } from '@/components/site-footer'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://erp-navigation-concept.vercel.app'),
  title: 'ERP navigation concept',
  description: 'Six navigation layers, one rule: the active tab is the only source of truth. Compare today’s behaviour with the concept.',
  openGraph: {
    title: 'ERP navigation concept',
    description: 'Six navigation layers, one rule: the active tab is the only source of truth.',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: 'ERP navigation concept' },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="de" className="h-full bg-background">
      <body className="flex h-dvh flex-col antialiased">
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <SiteFooter />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { NavHeader } from "@/components/nav-header"
import { Footer } from "@/components/footer"

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ClientComm AI - Intelligent Client Communication Platform',
  description: 'Transform your client communications with AI-powered automation. Streamline customer interactions, boost engagement, and drive growth with smart responses and analytics.',
  keywords: [
    'client communication',
    'AI automation',
    'customer engagement',
    'email automation',
    'SMS automation',
    'business communication',
    'client management',
    'AI copilot',
    'customer service automation',
    'communication analytics'
  ],
  openGraph: {
    title: 'ClientComm AI - Intelligent Client Communication Platform',
    description: 'Transform your client communications with AI-powered automation.',
    images: ['/og-image.jpg'], // Add your OG image
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ClientComm AI - Intelligent Client Communication Platform',
    description: 'Transform your client communications with AI-powered automation.',
    images: ['/twitter-image.jpg'], // Add your Twitter card image
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <div className="flex flex-col min-h-screen">
            <NavHeader />
            <main className="flex-1 pt-16">
              {children}
            </main>
            <Footer />
          </div>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
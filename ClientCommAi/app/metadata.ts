import { Metadata } from 'next';

export const siteConfig = {
  name: 'ClientComm',
  url: 'https://clientcomm.ai',
  description: 'Seamlessly manage client communications and grow your business with smart automation.',
  keywords: [
    'client communication',
    'business messaging',
    'ai messaging',
    'client management',
    'multiple companies',
    'ai-powered messaging',
    'smart scheduling',
    'automated follow-ups',
    'business automation',
    'client relationship management',
    'appointment scheduling',
    'message automation',
    'business growth',
    'client organization'
  ],
};

export const defaultMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  authors: [
    {
      name: 'ClientComm Team',
      url: siteConfig.url,
    },
  ],
  creator: 'ClientComm Team',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
    creator: '@clientcomm',
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },
  manifest: `${siteConfig.url}/site.webmanifest`,
};

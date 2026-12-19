import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import site from './data/site.json';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

const TITLE = `${site.name} · ${site.role}`;
const DESCRIPTION = site.summary;

export const metadata: Metadata = {
  metadataBase: new URL('https://matportfolio.vercel.app'),
  title: TITLE,
  description: DESCRIPTION,
  keywords: ['platform engineering', 'DevOps', 'CI/CD', 'portfolio', 'IT', 'Philippines'],
  authors: [{ name: site.name }],

  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: 'https://matportfolio.vercel.app/',
    siteName: `${site.name} Portfolio`,
    images: [
      {
        url: '/Profile.jpg',
        width: 1200,
        height: 630,
        alt: `${site.name} Profile and Portfolio Preview`,
      },
    ],
    locale: 'en_US',
    type: 'website',
  },

  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/Profile.jpg'],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#1E2729' },
    { media: '(prefers-color-scheme: light)', color: '#EEEAE4' },
  ],
};

// Runs before first paint: stored choice wins, else the OS setting (dark -> ink, light -> paper).
const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='ink'&&t!=='paper')t=matchMedia('(prefers-color-scheme: light)').matches?'paper':'ink';document.documentElement.dataset.theme=t})()`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import site from './data/site.json';
import ScanIntro from './components/site/ScanIntro';
import ResumeModal from './components/site/ResumeModal';
import GoLinks from './components/site/GoLinks';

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
// Then the scan-in flag (rev 9m): the scan plays once per tab, always with ?intro, never with reduced motion.
// html.scan hides the first screen until the scan canvas is ready (see styles/scan.css); the 4s
// failsafe drops it if the scan never started, so a failed script cannot leave the page blank.
const HEAD_SCRIPT = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='ink'&&t!=='paper')t=matchMedia('(prefers-color-scheme: light)').matches?'paper':'ink';d.dataset.theme=t;var q=/[?&]intro(=|&|$)/.test(location.search),s=null;try{s=sessionStorage.getItem('scan-seen')}catch(e){}if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&(q||!s))d.classList.add('scan');setTimeout(function(){if(d.classList.contains('scan')&&!d.classList.contains('scan-ready'))d.classList.remove('scan')},4000)})()`;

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
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
      </head>
      {/* Browser extensions (ColorZilla's cz-shortcut-listen, Grammarly, etc.) add attributes to <body>
          before React loads. This only ignores attribute differences on <body> itself, not its children. */}
      <body suppressHydrationWarning>
        {children}
        <ResumeModal />
        <GoLinks />
        <ScanIntro />
      </body>
    </html>
  );
}

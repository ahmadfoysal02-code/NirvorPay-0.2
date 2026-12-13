import type { Metadata } from 'next';
import './globals.css';
import GlobalSiteEffects from '@/components/GlobalSiteEffects';

export const metadata: Metadata = {
  title: 'নির্ভর পে (Nirvor Pay) - আধুনিক বিকাশ ও নগদ অটোমেটেড পেমেন্ট গেটওয়ে',
  description: 'ই-কমার্স ও এফ-কমার্স ব্যবসায়ীদের জন্য নিজস্ব বিকাশ, নগদ, রকেট এবং উপায়ের মাধ্যমে স্বয়ংক্রিয় পেমেন্ট নেওয়ার বিশ্বস্ত গেটওয়ে।',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn">
      <head>
        <link rel="icon" href="/logo-icon.png" />
        <link rel="apple-touch-icon" href="/logo-icon.png" />
        <meta name="theme-color" content="#0B1E3F" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col">
        {children}
        <GlobalSiteEffects />
      </body>
    </html>
  );
}

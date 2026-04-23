import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { UserProvider } from '@/context/user-context';
import { TopNav } from '@/components/nav/top-nav';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'LightWork AI — Operations Orchestration',
  description:
    'Intelligent operations layer for LightWork AI. OKR cascade, risk detection, and AI-powered weekly digests for a PropTech startup.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-gray-950 text-gray-100 min-h-screen`}>
        <UserProvider>
          <TooltipProvider>
            <TopNav />
            <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
              {children}
            </main>
            <Toaster richColors position="bottom-right" />
          </TooltipProvider>
        </UserProvider>
      </body>
    </html>
  );
}

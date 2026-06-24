import type { Metadata } from 'next';
import './globals.css';
import { Sarabun } from "next/font/google";
import { cn } from "@/lib/utils";
import { Toaster } from 'react-hot-toast';
import { Providers } from '@/components/Providers';

const sarabun = Sarabun({ subsets: ['latin', 'thai'], weight: ['300', '400', '500', '600', '700'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Lab Material Management',
  description: 'Laboratory Material Management System',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={cn("font-sans", sarabun.variable)}>
      <body suppressHydrationWarning>
        <Providers>
          {children}
          <Toaster position="top-right" />
        </Providers>
      </body>
    </html>
  );
}

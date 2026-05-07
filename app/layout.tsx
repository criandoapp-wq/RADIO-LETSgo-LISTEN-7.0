import type {Metadata} from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ 
  subsets: ['latin'], 
  variable: '--font-sans',
  weight: ['300', '400', '600', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Let's Go Listen",
  description: "A rádio que não para! Música ao vivo, chat em tempo real e integração social.",
};

export const dynamic = 'force-dynamic';

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="pt-br" className={`${inter.variable}`}>
      <body className="font-sans antialiased text-white bg-black" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

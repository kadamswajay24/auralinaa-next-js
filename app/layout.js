import { Outfit } from 'next/font/google';
import './globals.css';

const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' });

export const metadata = {
  title: 'Auralinaa Foods — Seafood from Taloja’s fishing boats',
  description: 'Seafood from Taloja’s fishing boats, priced by the kilo and delivered fresh.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${outfit.variable} font-outfit`}>
        {children}
      </body>
    </html>
  );
}

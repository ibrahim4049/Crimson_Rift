import './globals.css';
import LiveSupportWidget from '@/components/LiveSupportWidget';

export const metadata = {
  title: 'Crimson Rift — Ranks, Store & Updates',
  description: 'Paper 1.21.11 Minecraft network built for smooth survival, competitive battles, and fair progression.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col overflow-x-hidden antialiased">
        {children}
        <LiveSupportWidget />
      </body>
    </html>
  );
}

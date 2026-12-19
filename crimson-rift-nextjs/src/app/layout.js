import './globals.css';
import LiveSupportWidget from '@/components/LiveSupportWidget';

export const metadata = {
  metadataBase: new URL('https://crimson-rift.vercel.app'),
  title: {
    default: 'Crimson Rift — Paper 1.21.11 Minecraft Network',
    template: '%s | Crimson Rift'
  },
  description:
    'Paper 1.21.11 Minecraft network built for smooth survival, competitive battles, LifeStealZ, BedWars, and fair progression. Join crimsonrift.enderman.cloud!',
  keywords: ['Crimson Rift', 'Minecraft server', 'Bangladesh Minecraft', 'Paper 1.21.11', 'LifeStealZ', 'BedWars', 'Survival SMP'],
  openGraph: {
    title: 'Crimson Rift — Ranks, Store & Updates',
    description:
      'Play smooth Survival, LifeStealZ, and 4-Team BedWars on Paper 1.21.11. Instant ranks, virtual Lucky Crate keys & daily rewards.',
    url: 'https://crimson-rift.vercel.app',
    siteName: 'Crimson Rift',
    images: [
      {
        url: '/hero-citadel.jpg',
        width: 1200,
        height: 630,
        alt: 'Crimson Rift Minecraft Network'
      }
    ],
    locale: 'en_US',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Crimson Rift — Minecraft Network',
    description:
      'Paper 1.21.11 Minecraft server • Survival, LifeStealZ & BedWars • IP: crimsonrift.enderman.cloud',
    images: ['/hero-citadel.jpg']
  }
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

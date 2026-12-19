import { notFound } from 'next/navigation';
import CrimsonRiftPortal from '@/components/CrimsonRiftPortal';

const VALID_SECTIONS = {
  home: 'home',
  store: 'store',
  updates: 'updates',
  vote: 'vote',
  redeem: 'redeem',
  support: 'support',
  orders: 'orders'
};

export function generateStaticParams() {
  return Object.keys(VALID_SECTIONS).map((section) => ({ section }));
}

export default function SectionPage({ params }) {
  const mapped = VALID_SECTIONS[(params?.section || '').toLowerCase()];
  if (!mapped) notFound();
  return <CrimsonRiftPortal initialRoute={mapped} />;
}

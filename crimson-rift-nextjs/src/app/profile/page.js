import PlayerAuthPage from '@/components/PlayerAuthPage';

export const metadata = {
  title: 'Player Profile — Crimson Rift',
  description: 'View your Crimson Rift player profile, store orders, and daily redeem history.'
};

export default function ProfilePage() {
  return <PlayerAuthPage view="profile" />;
}

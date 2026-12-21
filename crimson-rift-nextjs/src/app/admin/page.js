import AdminDashboard from '@/components/AdminDashboard';
import MotdAdminCard from '@/components/MotdAdminCard';

export const metadata = {
  title: 'Admin Dashboard — Crimson Rift',
  robots: 'noindex, nofollow'
};

export default function AdminPage() {
  return (
    <>
      <AdminDashboard />
      <div style={{ display: 'flex', justifyContent: 'center', padding: '0 16px 40px' }}>
        <MotdAdminCard />
      </div>
    </>
  );
}

import { redirect } from 'next/navigation';
import Studio from '@/components/Studio';
import SignOut from '@/components/SignOut';
import { hasSupabase } from '@/lib/env';
import { currentUser } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export default async function Home() {
  if (!hasSupabase) return <Studio signedIn={false} account={null} />;
  const { user, approved } = await currentUser();
  if (!user) redirect('/login');
  if (!approved) {
    return (
      <main className="center">
        <div className="window pink plain">
          <h1 className="small-title">Not approved yet</h1>
          <p>{user.email} is not on the approved list. Ask the owner to add it.</p>
          <SignOut />
        </div>
      </main>
    );
  }
  return <Studio signedIn account={<><span>{user.email}</span><SignOut /></>} />;
}

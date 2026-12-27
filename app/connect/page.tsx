'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Section from '@/components/Section';
import { useSession } from '@/components/Session';
import { saveAccount, saveChannel } from '@/lib/channels';
import { GOOGLE_CLIENT_ID } from '@/lib/env';
import { myChannel, pickAccount, rememberToken, youtubeToken } from '@/lib/youtube';

export default function Connect() {
  const { signedIn, clientId, setClientId, accounts, reload } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);

  async function task(fn: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await fn();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  const connect = (account: string) => task(async () => {
    const token = await youtubeToken(clientId, account);
    const channel = { ...(await myChannel(token)), account };
    await saveChannel(signedIn, channel);
    rememberToken(channel.id, token);
    await reload();
    router.push(`/channel/${channel.id}`);
  });

  return (
    <main>
      <header className="grid"><h1>Connect.</h1><p className="lead">Pick the account, then the channel in Google&apos;s window.</p></header>
      <Section title="Add a channel" step={1}>
        {!GOOGLE_CLIENT_ID && (
          <label>Google Client ID<input value={clientId} onChange={(e) => setClientId(e.target.value.trim())} /></label>
        )}
        {accounts.map((account) => (
          <div key={account}>
            <h3>{account}</h3>
            <button className="primary" disabled={busy} onClick={() => connect(account)}>Connect a channel →</button>
          </div>
        ))}
        <p>
          <button disabled={busy} onClick={() => task(async () => { await saveAccount(signedIn, await pickAccount(clientId)); await reload(); })}>
            + Add another Google account
          </button>
        </p>
        <p role="status">{message}</p>
        <details>
          <summary>Having trouble connecting?</summary>
          <ol>
            <li>In Google Cloud: Google Auth Platform → Audience → Test users. Add every Gmail you want to connect.</li>
            <li>Add exactly <code>{origin}</code> to your OAuth client&apos;s Authorized JavaScript origins.</li>
            <li>Allow pop-ups for this site.</li>
          </ol>
        </details>
      </Section>
    </main>
  );
}

'use client';
import { useCallback, useEffect, useState } from 'react';
import Script from 'next/script';
import Section from './Section';
import { loadLibrary, removeAccount, removeChannel, saveAccount, saveChannel } from '@/lib/channels';
import { GOOGLE_CLIENT_ID } from '@/lib/env';
import { myChannel, pickAccount, youtubeToken, type Channel } from '@/lib/youtube';

type Props = {
  signedIn: boolean;
  clientId: string;
  onClientId: (value: string) => void;
  selected: Channel | null;
  onSelect: (channel: Channel | null) => void;
};

export default function Channels({ signedIn, clientId, onClientId, selected, onSelect }: Props) {
  const [accounts, setAccounts] = useState<string[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);

  const reload = useCallback(async (selectId?: string) => {
    const data = await loadLibrary(signedIn);
    setAccounts(data.accounts);
    setChannels(data.channels);
    const id = selectId ?? localStorage.getItem('selected-channel');
    onSelect(data.channels.find((c) => c.id === id) ?? data.channels[0] ?? null);
  }, [signedIn, onSelect]);

  useEffect(() => { reload().catch((e) => setMessage(e.message)); }, [reload]);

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

  const choose = (channel: Channel) => {
    localStorage.setItem('selected-channel', channel.id);
    onSelect(channel);
  };

  const addAccount = () => task(async () => {
    const email = await pickAccount(clientId);
    await saveAccount(signedIn, email);
    await reload();
    setMessage(`Added ${email}. Now add its channels.`);
  });

  const addChannel = (account: string) => task(async () => {
    const found = await myChannel(await youtubeToken(clientId, account));
    const channel = { ...found, account };
    await saveChannel(signedIn, channel);
    localStorage.setItem('selected-channel', channel.id);
    await reload(channel.id);
    setMessage(`Added ${channel.name} under ${account}.`);
  });

  return (
    <Section title="Accounts and channels" step={1}>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      {!GOOGLE_CLIENT_ID && (
        <label>Google Client ID
          <input value={clientId} placeholder="xxxx.apps.googleusercontent.com" onChange={(e) => onClientId(e.target.value.trim())} />
        </label>
      )}
      <button className="primary" onClick={addAccount} disabled={busy}>+ Connect Google account</button>
      {accounts.length === 0 && <p className="hint">No accounts yet. Connect one to start.</p>}
      <div className="accounts">
        {accounts.map((account) => (
          <div className="account-box" key={account}>
            <div className="account-head">
              <strong>{account}</strong>
              <button className="small" disabled={busy} onClick={() => {
                if (confirm(`Remove ${account} and its channels from this app?`)) void task(async () => { await removeAccount(signedIn, account); await reload(); });
              }}>Remove</button>
            </div>
            <ul>
              {channels.filter((c) => c.account === account).map((c) => (
                <li key={c.id} className={selected?.id === c.id ? 'on' : ''}>
                  <button className="channel" aria-pressed={selected?.id === c.id} onClick={() => choose(c)}>
                    <img src={c.picture} alt="" width={36} height={36} referrerPolicy="no-referrer" />
                    <span>{c.name}</span>
                  </button>
                  <button className="small" aria-label={`Remove ${c.name}`} disabled={busy}
                    onClick={() => task(async () => { await removeChannel(signedIn, c.id); await reload(); })}>✕</button>
                </li>
              ))}
            </ul>
            <button disabled={busy} onClick={() => addChannel(account)}>+ Add channel</button>
          </div>
        ))}
      </div>
      {accounts.length > 0 && <p className="hint">Add channels one at a time: choose the account, then the channel in Google&apos;s window.</p>}
      <p role="status">{message}</p>
      <details>
        <summary>Can&apos;t connect another account?</summary>
        <ol>
          <li>In Google Cloud, open the OAuth consent screen (Audience) and add <strong>every</strong> Gmail address you want to connect under Test users.</li>
          <li>Under your OAuth client, add exactly <code>{origin}</code> to Authorized JavaScript origins. Changes can take a few minutes.</li>
          <li>Allow pop-ups for this site.</li>
          <li>In Google&apos;s window, pick &quot;Use another account&quot; if the address is not listed.</li>
        </ol>
      </details>
    </Section>
  );
}

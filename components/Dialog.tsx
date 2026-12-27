'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export type Notice = {
  kind: 'success' | 'error';
  title: string;
  message?: string;
  action?: { label: string; href: string };
};

const Context = createContext<(notice: Notice) => void>(() => {});
export const useNotify = () => useContext(Context);

/** The message of anything thrown. */
export const reason = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong.');

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const notify = useCallback((next: Notice) => setNotice(next), []);

  useEffect(() => {
    if (notice && !dialog.current?.open) dialog.current?.showModal();
  }, [notice]);

  const close = () => dialog.current?.close();
  const external = notice?.action?.href.startsWith('http');

  return (
    <Context.Provider value={notify}>
      {children}
      <dialog ref={dialog} className={notice?.kind} onClose={() => setNotice(null)} aria-labelledby="dialog-title">
        {notice && (
          <>
            <span className="mark" aria-hidden="true">{notice.kind === 'success' ? '✓' : '!'}</span>
            <h2 id="dialog-title">{notice.title}</h2>
            {notice.message && <p>{notice.message}</p>}
            {notice.action && (external
              ? <a className="button" href={notice.action.href} target="_blank" rel="noreferrer">{notice.action.label}</a>
              : <Link className="button" href={notice.action.href} onClick={close}>{notice.action.label}</Link>)}
            <button onClick={close}>Close</button>
          </>
        )}
      </dialog>
    </Context.Provider>
  );
}

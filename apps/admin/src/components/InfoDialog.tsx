'use client';

import { useId, useRef, type ReactNode } from 'react';

/** Small "i" button that opens a native modal dialog (focus trap and Esc handled by the browser). */
export function InfoDialog({ title, children }: { title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = () => dialog.current?.close();
  return <>
    <button type="button" className="info-button" aria-haspopup="dialog" aria-label={title} title={title}
      onClick={() => dialog.current?.showModal()}>i</button>
    <dialog ref={dialog} className="info-dialog" aria-labelledby={titleId}
      onClick={event => { if (event.target === dialog.current) close(); }}>
      <div className="info-dialog-body">
        <header><h2 id={titleId}>{title}</h2>
          <button type="button" className="info-close" aria-label="Fechar" onClick={close}>×</button></header>
        {children}
      </div>
    </dialog>
  </>;
}

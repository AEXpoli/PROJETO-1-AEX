'use client';

import { useFormStatus } from 'react-dom';
import type { ReactNode } from 'react';

/** Submit button for server-action forms: disables itself and shows progress while the action runs. */
export function PendingButton({ children, pendingLabel, className, ariaLabel }: {
  children: ReactNode; pendingLabel: string; className?: string; ariaLabel?: string;
}) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending} aria-disabled={pending} aria-label={pending ? pendingLabel : ariaLabel}>
    {pending ? <><span className="spinner" aria-hidden="true" />{pendingLabel}</> : children}
  </button>;
}

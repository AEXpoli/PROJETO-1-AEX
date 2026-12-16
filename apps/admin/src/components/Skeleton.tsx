import type { CSSProperties, ReactNode } from 'react';

/** A single placeholder bar. Decorative: screen readers hear only the page's status message. */
export function Bone({ width = '100%', height = 14, style }: { width?: CSSProperties['width']; height?: CSSProperties['height']; style?: CSSProperties }) {
  return <span className="sk" aria-hidden="true" style={{ width, height, ...style }} />;
}

/** Wraps a whole loading page: announces it once and hides the decorative shapes. */
export function SkeletonPage({ label, children }: { label: string; children: ReactNode }) {
  return <div className="sk-page" role="status" aria-live="polite" aria-busy="true">
    <span className="visually-hidden">{label}</span>
    <div aria-hidden="true" className="sk-content">{children}</div>
  </div>;
}

export function SkeletonHeading() {
  return <header className="page-heading">
    <Bone width={140} height={11} /><Bone width="min(420px, 80%)" height={30} /><Bone width="min(620px, 95%)" height={14} />
  </header>;
}

export function SkeletonMetrics() {
  return <div className="metrics">{Array.from({ length: 4 }, (_, index) => <article className="metric" key={index}>
    <Bone width="60%" height={12} /><Bone width="45%" height={34} style={{ margin: '10px 0 6px' }} /><Bone width="80%" height={12} />
  </article>)}</div>;
}

export function SkeletonChart() {
  return <section className="panel sk-panel">
    <Bone width="40%" height={18} />
    {[86, 64, 72, 48].map((width, index) => <div className="sk-chart-row" key={index}>
      <Bone width="30%" height={12} /><Bone width={`${width}%`} height={18} />
    </div>)}
  </section>;
}

export function SkeletonTable({ rows = 5, columns = 5, title = true }: { rows?: number; columns?: number; title?: boolean }) {
  return <section className="panel">
    {title && <div className="panel-heading"><Bone width={220} height={20} /><Bone width={110} height={14} /></div>}
    <div className="sk-table">
      <div className="sk-row sk-head">{Array.from({ length: columns }, (_, index) => <Bone key={index} width="70%" height={11} />)}</div>
      {Array.from({ length: rows }, (_, row) => <div className="sk-row" key={row}>
        {Array.from({ length: columns }, (_, column) => <Bone key={column} width={column === 0 ? '85%' : `${50 + ((row + column) % 3) * 12}%`} height={13} />)}
      </div>)}
    </div>
  </section>;
}

export function SkeletonSimulations({ count = 3 }: { count?: number }) {
  return <div className="simulation-list">{Array.from({ length: count }, (_, index) => <article className="panel simulation" key={index}>
    <Bone width={52} height={44} />
    <div className="simulation-content sk-stack"><Bone width={110} height={11} /><Bone width="55%" height={22} /><Bone width="35%" height={14} /></div>
    <div className="sk-stack sk-end"><Bone width={70} height={11} /><Bone width={44} height={20} /></div>
  </article>)}</div>;
}

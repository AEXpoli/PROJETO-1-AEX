import { Bone, SkeletonChart, SkeletonHeading, SkeletonMetrics, SkeletonPage, SkeletonTable } from '../../components/Skeleton';

// Dashboard (and fallback for any panel route without its own loading state).
export default function DashboardLoading() {
  return <SkeletonPage label="Carregando os dados da organização…">
    <SkeletonHeading />
    <div className="overview-context"><Bone width={180} height={13} /><Bone width={150} height={13} /></div>
    <SkeletonMetrics />
    <div className="report-grid"><SkeletonChart /><SkeletonChart /></div>
    <SkeletonTable rows={3} columns={6} />
  </SkeletonPage>;
}

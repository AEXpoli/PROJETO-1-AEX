import { SkeletonChart, SkeletonHeading, SkeletonMetrics, SkeletonPage, SkeletonTable } from '../../../components/Skeleton';

export default function ResultsLoading() {
  return <SkeletonPage label="Carregando resultados…">
    <SkeletonHeading />
    <SkeletonMetrics />
    <SkeletonChart />
    <SkeletonTable rows={3} columns={6} />
    <SkeletonTable rows={2} columns={7} />
    <SkeletonTable rows={5} columns={5} />
  </SkeletonPage>;
}

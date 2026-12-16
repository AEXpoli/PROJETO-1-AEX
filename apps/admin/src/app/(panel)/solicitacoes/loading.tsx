import { SkeletonHeading, SkeletonPage, SkeletonTable } from '../../../components/Skeleton';

export default function AccessRequestsLoading() {
  return <SkeletonPage label="Carregando solicitações de acesso…">
    <SkeletonHeading />
    <SkeletonTable rows={3} columns={4} />
    <SkeletonTable rows={2} columns={5} />
  </SkeletonPage>;
}

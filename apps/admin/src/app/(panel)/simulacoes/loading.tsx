import { Bone, SkeletonHeading, SkeletonPage, SkeletonSimulations } from '../../../components/Skeleton';

export default function SimulationsLoading() {
  return <SkeletonPage label="Carregando simulações…">
    <SkeletonHeading />
    <Bone width={120} height={13} />
    <SkeletonSimulations />
  </SkeletonPage>;
}

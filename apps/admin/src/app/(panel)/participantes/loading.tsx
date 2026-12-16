import { Bone, SkeletonHeading, SkeletonPage, SkeletonTable } from '../../../components/Skeleton';

export default function ParticipantsLoading() {
  return <SkeletonPage label="Carregando participantes…">
    <SkeletonHeading />
    <section className="panel">
      <div className="panel-heading"><Bone width={220} height={20} /><Bone width={140} height={14} /></div>
      <div className="filters"><Bone width={260} height={44} /><Bone width={200} height={44} /><Bone width={130} height={44} /></div>
      <SkeletonTable rows={6} columns={8} title={false} />
    </section>
  </SkeletonPage>;
}

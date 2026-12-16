import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExercisePlayer } from '../../components/exercises/ExercisePlayer';
import { Button, Header, Screen } from '../../components/ui';
import { colors } from '../../theme';
import { useProgress } from '../../progression/ProgressProvider';
import { useTrainingResource } from '../../progression/useTrainingResource';
import { ResourceStatus } from '../../components/TrainingStatus';
import type { ApiTrainingService } from '../../services/apiTrainingService';

async function loadExercise(service: ApiTrainingService, id: string) {
  const [exercise, pending] = await Promise.all([service.getExercise(id), service.getPendingAttempt(id)]);
  return { exercise, pending };
}

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { exercises, isCompleted } = useProgress();
  const resource = useTrainingResource(id, loadExercise);
  const index = exercises.findIndex((exercise) => exercise.id === id);
  const exercise = resource.data?.exercise;
  const next = exercises.find((item) => item.moduleId === exercise?.moduleId && item.id !== id && !isCompleted(item.id));
  const exit = () => router.replace('/atividades');

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      {exercise ? (
        <ExercisePlayer key={exercise.id} exercise={exercise} pending={resource.data?.pending ?? null} position={Math.max(1, index + 1)} total={Math.max(1, exercises.length)}
          onExit={exit} onModuleSummary={() => router.replace(`/conclusao/${exercise.moduleId}`)}
          {...(next ? { onNext: () => router.replace(`/exercicio/${next.id}`) } : {})} />
      ) : (
        <Screen>
          <Header eyebrow="ATIVIDADES" title="Sua próxima prática" />
          <ResourceStatus error={resource.error} retry={resource.retry} />
          <Button label="Ver atividades" onPress={exit} />
        </Screen>
      )}
    </SafeAreaView>
  );
}

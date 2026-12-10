import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import type { Exercise, LearningModule as ApiModule, TrainingProgress } from '@aex/types/training';
import type { LearningModule } from '../data/learning';
import { useAuth } from '../auth/AuthProvider';
import { Button, Header, Screen } from '../components/ui';
import { textStyles } from '../theme';
import { createTrainingService } from '../services/trainingService';
import { trainingMessage, type ApiTrainingService } from '../services/apiTrainingService';

function useProgressValue(initialExercises: readonly Exercise[], initial: TrainingProgress, initialModules: readonly ApiModule[], service: ApiTrainingService) {
  const [state, setState] = useState(initial);
  const [exercises, setExercises] = useState(initialExercises);
  const [catalog, setCatalog] = useState(initialModules);
  const [syncError, setSyncError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const modules: LearningModule[] = catalog.map(module => {
    const progress = state.modules.find(item => item.moduleId === module.id);
    const available = exercises.filter(exercise => exercise.moduleId === module.id);
    return { ...module, minutes: 5, topics: available.map(exercise => exercise.title),
      lessons: available.length, completed: progress?.completed ?? 0,
      status: progress?.isComplete ? 'completed' : available.length ? 'current' : 'locked' };
  });
  return {
    state, modules, exercises, service, syncError, refreshing,
    summary: state.summary, achievements: state.achievements,
    recommendedModule: modules.find(module => module.status === 'current') ?? modules.find(module => module.status === 'completed'),
    refresh: async () => {
      setRefreshing(true);
      try {
        const [nextCatalog, nextExercises, nextProgress] = await Promise.all([service.getModules(), service.getExercises(), service.getProgress()]);
        setCatalog(nextCatalog); setExercises(nextExercises); setState(nextProgress); setSyncError('');
      } catch (error) { setSyncError(trainingMessage(error)); }
      finally { setRefreshing(false); }
    },
    submit: async (exerciseId: string, optionId: string) => {
      const result = await service.submitAnswer(exerciseId, optionId);
      // A failed refresh must not hide a result already committed by the API.
      try { setState(await service.getProgress()); setSyncError(''); }
      catch { setSyncError('Resposta registrada. Toque em Continuar para atualizar seu progresso.'); }
      return result;
    },
    complete: async (attemptId: string) => {
      setState(await service.completeAttempt(attemptId)); setSyncError('');
    },
    isCompleted: (exerciseId: string) => state.completions.some(item => item.exerciseId === exerciseId),
  };
}
const ProgressContext = createContext<ReturnType<typeof useProgressValue> | null>(null);
function ReadyProgressProvider({ children, exercises, progress, modules, service }: PropsWithChildren<{
  exercises: readonly Exercise[]; progress: TrainingProgress; modules: readonly ApiModule[]; service: ApiTrainingService;
}>) {
  const value = useProgressValue(exercises, progress, modules, service);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
type LoadState = { status: 'loading' } | { status: 'failed'; message: string }
  | { status: 'ready'; exercises: readonly Exercise[]; progress: TrainingProgress; modules: readonly ApiModule[]; service: ApiTrainingService };

export function ProgressProvider({ children, participantId }: PropsWithChildren<{ participantId: string }>) {
  const { getAccessToken, denyAccess, logout } = useAuth();
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const service = createTrainingService(participantId, () => getAccessToken(participantId), status => denyAccess(participantId, status));
    void Promise.all([service.getExercises(), service.getProgress(), service.getModules()]).then(([exercises, progress, modules]) => {
      if (active) setLoad({ status: 'ready', exercises, progress, modules, service });
    }).catch(error => { if (active) setLoad({ status: 'failed', message: trainingMessage(error) }); });
    return () => { active = false; service.dispose(); };
  }, [retry, participantId, getAccessToken, denyAccess]);
  if (load.status === 'ready') return <ReadyProgressProvider exercises={load.exercises} progress={load.progress} modules={load.modules} service={load.service}>{children}</ReadyProgressProvider>;
  return <Screen>
    <Header eyebrow="AEX" title={load.status === 'loading' ? 'Recuperando seu progresso…' : 'Não foi possível recuperar seu progresso'}
      description={load.status === 'loading' ? 'Só um instante. Vamos continuar de onde você parou.' : load.message} />
    {load.status === 'loading' ? <ActivityIndicator accessibilityLabel="Carregando conteúdos e progresso" size="large" /> : <>
      <Text style={textStyles.body}>Seu histórico continua salvo na sua conta.</Text>
      <Button label="Tentar novamente" onPress={() => { setLoad({ status: 'loading' }); setRetry(value => value + 1); }} />
      <Button label="Sair desta conta" secondary onPress={() => { void logout(); }} />
    </>}
  </Screen>;
}
export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('ProgressProvider é necessário para acessar o progresso.');
  return context;
}

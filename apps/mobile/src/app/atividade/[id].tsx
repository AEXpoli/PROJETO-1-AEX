import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Button, Card, Header, ProgressBar, Screen, uiStyles } from '../../components/ui';
import { useProgress } from '../../progression/ProgressProvider';
import { LocalProgressNote } from '../../components/LearningRewards';
import { colors, textStyles } from '../../theme';
import { useTrainingResource } from '../../progression/useTrainingResource';
import { ResourceStatus } from '../../components/TrainingStatus';
import type { ApiTrainingService } from '../../services/apiTrainingService';

async function loadModule(service: ApiTrainingService, id: string) {
  const [module, exercises] = await Promise.all([service.getModule(id), service.getModuleExercises(id)]);
  return { module, exercises };
}

export default function ActivityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { modules, isCompleted } = useProgress();
  const resource = useTrainingResource(id, loadModule);
  const availableExercises = resource.data?.exercises ?? [];
  const progress = modules.find(item => item.id === id);
  const module = resource.data ? { ...resource.data.module, minutes: 5, topics: availableExercises.map(exercise => exercise.title),
    lessons: availableExercises.length, completed: progress?.completed ?? 0, status: progress?.status ?? 'current' } : null;
  const goBack = () => {
    // Na web, o "voltar" do histórico pode sair do app (ex.: para o admin): usa sempre um destino do app.
    if (Platform.OS !== 'web' && router.canGoBack()) router.back();
    else router.replace('/atividades');
  };

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen>
        <Button label="Voltar" icon="back" secondary onPress={goBack} />
        {!module ? (
          <>
            <Header eyebrow="ATIVIDADES" title="Conheça o tema" />
            <ResourceStatus error={resource.error} retry={resource.retry} />
            <Button label="Ver atividades" onPress={() => router.replace('/atividades')} />
          </>
        ) : availableExercises.length === 0 ? (
          <>
            <Header eyebrow="PRÓXIMOS PASSOS" title={module.title} />
            <Card>
              <Badge label="Em breve" icon="book" />
              <Text style={textStyles.body}>Ainda não há exercícios disponíveis neste tema. Volte mais tarde ou explore sua jornada.</Text>
              <Button label="Atualizar tema" secondary onPress={resource.retry} />
              <Button label="Ver minha jornada" icon="journey" onPress={() => router.replace('/jornada')} />
            </Card>
          </>
        ) : (
          <>
            <Header eyebrow="CONHEÇA O TEMA" title={module.title} description={module.description} />
            <Badge label={`Cerca de ${module.minutes} minutos por atividade`} icon="clock" />
            <ProgressBar label="Exercícios concluídos" completed={module.completed} total={module.lessons} />
            {module.status === 'completed' ? <Button label="Ver conclusão do módulo" onPress={() => router.push(`/conclusao/${module.id}`)} /> : null}
            <Card>
              <Text accessibilityRole="header" style={textStyles.heading}>O que vamos aprender</Text>
              {module.topics.map((topic, index) => (
                <View key={topic} style={uiStyles.section}>
                  <Text style={textStyles.body}>{index + 1}. {topic}</Text>
                </View>
              ))}
            </Card>
            {availableExercises.length > 0 ? (
              <View style={uiStyles.section}>
                <Text accessibilityRole="header" style={textStyles.heading}>Vamos praticar?</Text>
                {availableExercises.map((exercise) => (
                  <Card key={exercise.id}>
                    <Badge label={isCompleted(exercise.id) ? 'Concluído' : 'A concluir'} icon={isCompleted(exercise.id) ? 'check' : 'book'} />
                    <Text accessibilityRole="header" style={textStyles.heading}>{exercise.title}</Text>
                    <Text style={textStyles.detail}>{exercise.introduction}</Text>
                    <Button label={isCompleted(exercise.id) ? 'Praticar novamente' : 'Iniciar exercício'} hint={`Abre ${exercise.title}`}
                      onPress={() => router.push(`/exercicio/${exercise.id}`)} />
                  </Card>
                ))}
              </View>
            ) : <Card tone="gold">
              <Text accessibilityRole="header" style={textStyles.heading}>Os exercícios estão chegando</Text>
              <Text style={textStyles.body}>Ainda não há exercícios disponíveis neste tema. Volte mais tarde.</Text>
            </Card>}
            <Button label="Ver minha jornada" icon="journey" onPress={() => router.replace('/jornada')} />
            <LocalProgressNote />
          </>
        )}
      </Screen>
    </SafeAreaView>
  );
}

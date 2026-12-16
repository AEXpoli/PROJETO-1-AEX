import { ActivityIndicator, Text, View } from 'react-native';
import { useProgress } from '../progression/ProgressProvider';
import { textStyles } from '../theme';
import { Button, uiStyles } from './ui';

export function ResourceStatus({ error, retry }: { error?: string | undefined; retry: () => void }) {
  return <View style={uiStyles.section}>
    {error ? <>
      <Text accessibilityRole="alert" style={textStyles.body}>{error}</Text>
      <Button label="Tentar novamente" onPress={retry} />
    </> : <>
      <ActivityIndicator size="large" accessibilityLabel="Carregando atividade" />
      <Text accessibilityLiveRegion="polite" style={textStyles.body}>Carregando atividade…</Text>
    </>}
  </View>;
}

export function TrainingStatus() {
  const { modules, exercises, syncError, refreshing, refresh } = useProgress();
  return <View style={uiStyles.section}>
    {!modules.length || !exercises.length ? <Text style={textStyles.body}>Ainda não há atividades disponíveis. Tente atualizar mais tarde ou fale com sua instituição.</Text> : null}
    {syncError ? <Text accessibilityRole="alert" style={textStyles.body}>{syncError}</Text> : null}
    <Button label={refreshing ? 'Atualizando…' : 'Atualizar atividades e progresso'} secondary disabled={refreshing} onPress={() => { void refresh(); }} />
  </View>;
}

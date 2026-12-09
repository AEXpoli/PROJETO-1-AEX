import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../../../theme';
import { SCENARIO_TIME, ScenarioText, scenarioStyles } from './parts';

/** Balão de mensagem recebida. O leitor de tela anuncia "Mensagem de X, 10:42: …". */
export function MessageBubble({ sender, text, tone, tail = true }: {
  sender: string; text: string; tone: 'chat' | 'sms'; tail?: boolean;
}) {
  return (
    <View accessible accessibilityLabel={`Mensagem de ${sender}, ${SCENARIO_TIME}: ${text}`}
      style={[styles.bubble, tone === 'chat' ? styles.chat : styles.sms, tail && styles.tail]}>
      <ScenarioText text={text} />
      <Text style={scenarioStyles.time}>{SCENARIO_TIME}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '92%', alignSelf: 'flex-start', paddingHorizontal: spacing.medium, paddingTop: 12, paddingBottom: 8, gap: 4, borderRadius: radius.control },
  chat: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  sms: { backgroundColor: colors.track },
  tail: { borderTopLeftRadius: 4 },
});

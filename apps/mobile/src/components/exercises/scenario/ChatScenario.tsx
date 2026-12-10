import { StyleSheet, Text, View } from 'react-native';
import type { Exercise } from '@aex/types/training';
import { colors, spacing } from '../../../theme';
import { MessageBubble } from './MessageBubble';
import { Avatar, ContextNote, DisabledReply, scenarioStyles } from './parts';

/** Conversa no estilo de um aplicativo de mensagens, com as cores do tema e sem marca de nenhum aplicativo. */
export function ChatScenario({ scenario }: { scenario: Exercise['scenario'] }) {
  const parts = scenario.parts ?? [scenario.message];
  return (
    <View style={scenarioStyles.frame}>
      <View style={styles.header}>
        <Avatar background={colors.softGreen} color={colors.primary} />
        <View style={styles.headerText}>
          <Text accessibilityRole="header" accessibilityLabel={`Conversa com ${scenario.sender}`} style={styles.name}>{scenario.sender}</Text>
          <Text style={styles.status}>conversa · visto por último hoje</Text>
        </View>
      </View>
      <View style={[scenarioStyles.body, styles.body]}>
        {scenario.context ? <ContextNote text={scenario.context} /> : null}
        <View style={scenarioStyles.dayChip}><Text style={scenarioStyles.dayText}>Hoje</Text></View>
        <View style={styles.bubbles}>
          {parts.map((part, index) => <MessageBubble key={index} sender={scenario.sender} text={part} tone="chat" tail={index === 0} />)}
        </View>
        {scenario.note ? <ContextNote text={scenario.note} /> : null}
      </View>
      <DisabledReply label="Responder está desativado nesta simulação." />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.medium, backgroundColor: colors.primary },
  headerText: { flex: 1, gap: 2 },
  name: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.surface },
  status: { fontSize: 16, lineHeight: 22, color: colors.softGreen },
  body: { backgroundColor: colors.background },
  bubbles: { gap: 6 },
});

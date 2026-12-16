import { StyleSheet, Text, View } from 'react-native';
import type { Exercise } from '@aex/types/training';
import { colors, spacing, textStyles } from '../../../theme';
import { MessageBubble } from './MessageBubble';
import { Avatar, ContextNote, DisabledReply, SCENARIO_TIME, scenarioStyles } from './parts';

/** Mensagem de texto (SMS): remetente centralizado e balão cinza, diferente da conversa. */
export function SmsScenario({ scenario }: { scenario: Exercise['scenario'] }) {
  const parts = scenario.parts ?? [scenario.message];
  return (
    <View style={scenarioStyles.frame}>
      <View style={styles.header}>
        <Avatar size={60} />
        <Text accessibilityRole="header" accessibilityLabel={`Mensagem de texto de ${scenario.sender}`} style={[textStyles.heading, styles.center]}>{scenario.sender}</Text>
        <Text style={[textStyles.detail, styles.center]}>Mensagem de texto</Text>
      </View>
      <View style={scenarioStyles.body}>
        {scenario.context ? <ContextNote text={scenario.context} /> : null}
        <Text style={[textStyles.detail, styles.center]}>Hoje, {SCENARIO_TIME}</Text>
        {parts.map((part, index) => <MessageBubble key={index} sender={scenario.sender} text={part} tone="sms" tail={index === 0} />)}
        {scenario.note ? <ContextNote text={scenario.note} /> : null}
      </View>
      <DisabledReply label="Responder está desativado nesta simulação." />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: 4, paddingVertical: spacing.medium, paddingHorizontal: spacing.medium, borderBottomWidth: 1, borderBottomColor: colors.border },
  center: { textAlign: 'center' },
});

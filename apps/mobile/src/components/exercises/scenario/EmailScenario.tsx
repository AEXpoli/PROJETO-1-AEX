import { StyleSheet, Text, View } from 'react-native';
import type { Exercise } from '@aex/types/training';
import { colors, spacing, textStyles } from '../../../theme';
import { Icon } from '../../Icon';
import { Avatar, ContextNote, SCENARIO_TIME, ScenarioText, scenarioStyles } from './parts';

/** E-mail aberto na caixa de entrada: assunto, remetente, horário e corpo. */
export function EmailScenario({ scenario }: { scenario: Exercise['scenario'] }) {
  const body = (scenario.parts ?? [scenario.message]).join('\n\n');
  const subject = scenario.subject ?? 'Sem assunto';
  return (
    <View style={scenarioStyles.frame}>
      <View style={styles.toolbar}>
        <Icon name="mail" color={colors.primary} size={24} />
        <Text style={textStyles.label}>Caixa de entrada</Text>
      </View>
      <View style={scenarioStyles.body}>
        <Text accessibilityRole="header" accessibilityLabel={`E-mail com o assunto: ${subject}`} style={textStyles.heading}>{subject}</Text>
        <View style={styles.from}>
          <Avatar size={48} />
          <View style={styles.fromText}>
            <Text style={textStyles.body}>De: <Text style={styles.bold}>{scenario.sender}</Text></Text>
            <Text style={textStyles.detail}>Para: você · Hoje, {SCENARIO_TIME}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View accessible accessibilityLabel={`E-mail de ${scenario.sender}, ${SCENARIO_TIME}: ${body}`}>
          <ScenarioText text={body} />
        </View>
        {scenario.note ? <ContextNote text={scenario.note} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: spacing.small, paddingHorizontal: spacing.medium, paddingVertical: 12, backgroundColor: colors.softGreen, borderBottomWidth: 1, borderBottomColor: colors.border },
  from: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fromText: { flex: 1 },
  bold: { fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.border },
});

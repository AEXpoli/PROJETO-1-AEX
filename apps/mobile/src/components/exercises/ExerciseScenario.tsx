import { StyleSheet, Text, View } from 'react-native';
import type { Exercise } from '@aex/types/training';
import { colors, radius, textStyles } from '../../theme';
import { Badge, Card } from '../ui';
import { ChatScenario } from './scenario/ChatScenario';
import { EmailScenario } from './scenario/EmailScenario';
import { IncomingCallScenario } from './scenario/IncomingCallScenario';
import { SmsScenario } from './scenario/SmsScenario';

const SCREENS = { chat: ChatScenario, sms: SmsScenario, email: EmailScenario, call: IncomingCallScenario } as const;

/** Mostra o cenário no formato do canal. O selo deixa claro que tudo é uma simulação. */
export function ExerciseScenario({ scenario }: { scenario: Exercise['scenario'] }) {
  const Screen = scenario.channel ? SCREENS[scenario.channel] : null;
  return (
    <Card>
      <Badge label="Simulação fictícia" icon="shield" />
      <Text accessibilityRole="header" style={textStyles.heading}>{scenario.label}</Text>
      {Screen ? <Screen scenario={scenario} /> : <PlainScenario scenario={scenario} />}
    </Card>
  );
}

/** Formato anterior, para conteúdos sem canal (por exemplo, os dados locais de demonstração). */
function PlainScenario({ scenario }: { scenario: Exercise['scenario'] }) {
  return (
    <>
      <Text style={textStyles.label}>{scenario.sender}</Text>
      <View style={[styles.message, scenario.kind === 'call' && styles.call]}>
        <Text style={textStyles.body}>{scenario.message}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  message: { backgroundColor: colors.softGreen, padding: 16, borderRadius: radius.control, borderTopLeftRadius: 4 },
  call: { backgroundColor: colors.softGold, borderTopLeftRadius: radius.control },
});

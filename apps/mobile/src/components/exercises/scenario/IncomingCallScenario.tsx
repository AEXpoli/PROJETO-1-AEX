import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAnimatedValue } from '../useAnimatedValue';
import type { Exercise } from '@aex/types/training';
import { colors, radius, spacing, textStyles } from '../../../theme';
import { Icon, type IconName } from '../../Icon';
import { useExerciseReducedMotion } from '../motion';
import { Avatar, ContextNote } from './parts';

type Phase = 'ringing' | 'declined' | 'answered';

/**
 * Ligação recebida simulada. Os botões só avançam a simulação: nada é discado nem encerrado.
 * Ao atender, a fala aparece como legenda em blocos curtos, no ritmo da pessoa.
 */
export function IncomingCallScenario({ scenario }: { scenario: Exercise['scenario'] }) {
  const lines = scenario.parts?.length ? scenario.parts : [scenario.message];
  const total = lines.length;
  const [phase, setPhase] = useState<Phase>('ringing');
  const [shown, setShown] = useState(1);
  const reducedMotion = useExerciseReducedMotion();
  const pulse = useAnimatedValue(1);

  // Pulso decorativo só enquanto chama e só se "reduzir movimento" estiver desligado.
  useEffect(() => {
    if (phase !== 'ringing' || reducedMotion !== false) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.12, duration: 900, easing: Easing.inOut((value) => Easing.quad(value)), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut((value) => Easing.quad(value)), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [phase, reducedMotion, pulse]);

  const lineLabel = (index: number) => (total > 1 ? `Fala ${index + 1} de ${total}` : 'Fala');

  function answer() {
    setPhase('answered');
    setShown(1);
    AccessibilityInfo.announceForAccessibility(`Ligação atendida. ${lineLabel(0)}: ${lines[0]}`);
  }
  function next() {
    const index = Math.min(shown, total - 1);
    setShown(index + 1);
    AccessibilityInfo.announceForAccessibility(`${lineLabel(index)}: ${lines[index]}`);
  }
  function showAll() {
    const rest = lines.slice(shown).join(' ');
    setShown(total);
    AccessibilityInfo.announceForAccessibility(rest);
  }

  if (phase === 'answered') {
    return (
      <View style={styles.screen}>
        <View style={styles.inCall}>
          <Avatar size={48} background={colors.softGreen} color={colors.primary} />
          <View style={styles.flex}>
            <Text accessibilityRole="header" accessibilityLabel={`Em ligação com ${scenario.sender}, simulada`} style={styles.nameSmall}>{scenario.sender}</Text>
            <Text style={styles.subtle}>Em ligação · simulada</Text>
          </View>
        </View>
        <Text style={styles.subtle}>Legenda do que a pessoa diz:</Text>
        <View style={styles.captions}>
          {lines.slice(0, shown).map((line, index) => (
            <View key={index} accessible accessibilityLabel={`${lineLabel(index)}. ${scenario.sender} diz: ${line}`}
              style={[styles.caption, index === shown - 1 && styles.captionCurrent]}>
              <Text style={styles.captionCount}>{lineLabel(index)}</Text>
              <Text style={styles.captionText}>“{line}”</Text>
            </View>
          ))}
        </View>
        {shown < total ? (
          <View style={styles.actions}>
            <CallAction label="Próxima fala" hint="Mostra a próxima parte do que a pessoa diz" onPress={next} />
            <CallAction label="Ver todas as falas" hint="Mostra o restante da ligação de uma vez" onPress={showAll} outline />
          </View>
        ) : (
          <View style={styles.actions}>
            <Text accessibilityLiveRegion="polite" style={styles.subtle}>Fim da fala de quem ligou. Agora responda à pergunta abaixo.</Text>
            <CallAction label="Ler desde o início" hint="Volta para a primeira fala" onPress={() => setShown(1)} outline />
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.caller}>
        <Animated.View style={[styles.ring, { transform: [{ scale: pulse }] }]}>
          <Avatar size={96} background={colors.softGreen} color={colors.primary} />
        </Animated.View>
        <Text accessibilityRole="header" accessibilityLabel={`Ligação recebida de ${scenario.sender}. ${phase === 'ringing' ? 'Chamando.' : 'Chamada recusada.'}`}
          style={styles.name}>{scenario.sender}</Text>
        <Text style={styles.ringing}>{phase === 'ringing' ? 'chamando…' : 'chamada recusada'}</Text>
      </View>
      {scenario.context ? <ContextNote text={scenario.context} color={colors.softGreen} /> : null}
      {phase === 'ringing' ? (
        <View style={styles.callButtons}>
          <RoundButton label="Atender" icon="phone" background={colors.softGreen} color={colors.primary}
            a11yLabel="Atender a ligação simulada" hint="Mostra em legenda o que a pessoa diz" onPress={answer} />
          <RoundButton label="Recusar" icon="phoneDown" background={colors.softGold} color={colors.gold}
            a11yLabel="Recusar a ligação simulada" hint="Nesta simulação, nada é encerrado de verdade" onPress={() => {
              setPhase('declined');
              AccessibilityInfo.announceForAccessibility('Chamada recusada nesta simulação. Para praticar, você pode ver o que a pessoa diria.');
            }} />
        </View>
      ) : (
        <View style={styles.actions}>
          <Text style={styles.body}>Chamada recusada nesta simulação.</Text>
          <Text style={styles.subtle}>Para praticar, veja o que a pessoa diria.</Text>
          <CallAction label="Ver o que a pessoa diria" hint="Mostra em legenda o que a pessoa diz" onPress={answer} />
        </View>
      )}
    </View>
  );
}

function RoundButton({ label, icon, background, color, a11yLabel, hint, onPress }: {
  label: string; icon: IconName; background: string; color: string; a11yLabel: string; hint: string; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityHint={hint} onPress={onPress}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}>
      <View style={[styles.circle, { backgroundColor: background }]}><Icon name={icon} color={color} size={38} /></View>
      <Text style={styles.roundLabel}>{label}</Text>
    </Pressable>
  );
}

function CallAction({ label, hint, onPress, outline = false }: { label: string; hint: string; onPress: () => void; outline?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} onPress={onPress}
      style={({ pressed }) => [styles.action, outline && styles.actionOutline, pressed && styles.pressed]}>
      <Text style={[styles.actionText, outline && styles.actionOutlineText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.ink, borderRadius: radius.control, padding: spacing.large, gap: spacing.large },
  caller: { alignItems: 'center', gap: spacing.small },
  ring: { padding: 10, borderRadius: 999, borderWidth: 2, borderColor: colors.softGreen, marginBottom: spacing.small },
  name: { fontSize: 28, lineHeight: 36, fontWeight: '700', color: colors.surface, textAlign: 'center' },
  ringing: { fontSize: 20, lineHeight: 28, color: colors.softGreen, textAlign: 'center' },
  callButtons: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', gap: spacing.medium },
  round: { alignItems: 'center', gap: spacing.small, minWidth: 120, minHeight: 60, paddingVertical: 4 },
  circle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  roundLabel: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: colors.surface },
  pressed: { opacity: 0.85 },
  inCall: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  nameSmall: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.surface },
  subtle: { fontSize: 18, lineHeight: 27, color: colors.softGreen },
  body: { ...textStyles.body, color: colors.surface, fontWeight: '700' },
  captions: { gap: spacing.small },
  caption: { gap: 4, padding: spacing.medium, borderRadius: radius.control, backgroundColor: colors.primaryPressed, borderWidth: 1, borderColor: colors.primary },
  captionCurrent: { borderWidth: 2, borderColor: colors.softGreen },
  captionCount: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.softGreen },
  captionText: { fontSize: 22, lineHeight: 32, color: colors.surface },
  actions: { gap: spacing.medium },
  action: { minHeight: 60, borderRadius: radius.control, paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.softGreen },
  actionOutline: { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.softGreen },
  actionText: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: colors.ink },
  actionOutlineText: { color: colors.surface },
});

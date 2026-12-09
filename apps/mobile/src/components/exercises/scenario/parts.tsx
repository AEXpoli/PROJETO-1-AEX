import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { colors, radius, spacing, textStyles } from '../../../theme';
import { Icon, type IconName } from '../../Icon';
import { splitAddresses } from '../../../services/scenarioPresentation.ts';

/** Horário fixo e fictício: o cenário não tem data real. */
export const SCENARIO_TIME = '10:42';

/** Texto com endereços em destaque, como num aplicativo real. Endereços são só texto: não há toque nem abertura de site. */
export function ScenarioText({ text, style, addressColor = colors.primary }: {
  text: string; style?: StyleProp<TextStyle>; addressColor?: string;
}) {
  return (
    <Text style={[textStyles.body, style]}>
      {splitAddresses(text).map((piece, index) => piece.address
        ? <Text key={index} style={[styles.address, { color: addressColor }]}>{piece.text}</Text>
        : piece.text)}
    </Text>
  );
}

export function Avatar({ size = 52, background = colors.track, color = colors.ink, icon = 'person' }: {
  size?: number; background?: string; color?: string; icon?: IconName;
}) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: background }]}>
      <Icon name={icon} color={color} size={Math.round(size * 0.55)} />
    </View>
  );
}

/** Nota fora da mensagem: quem diz ser o remetente, ou o que acontece depois. */
export function ContextNote({ text, color = colors.muted }: { text: string; color?: string }) {
  return (
    <View style={styles.note} accessible accessibilityLabel={`Observação: ${text}`}>
      <Icon name="info" color={color} size={22} />
      <Text style={[textStyles.detail, styles.noteText, { color }]}>{text}</Text>
    </View>
  );
}

/** Rodapé que deixa claro que não dá para responder. */
export function DisabledReply({ label }: { label: string }) {
  return (
    <View style={styles.reply}>
      <Text style={textStyles.detail}>{label}</Text>
    </View>
  );
}

export const scenarioStyles = StyleSheet.create({
  frame: { borderRadius: radius.control, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.surface },
  body: { padding: spacing.medium, gap: spacing.medium },
  time: { fontSize: 16, lineHeight: 22, color: colors.muted, alignSelf: 'flex-end' },
  dayChip: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.track },
  dayText: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.ink },
});

const styles = StyleSheet.create({
  address: { fontWeight: '700', textDecorationLine: 'underline' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.small },
  noteText: { flex: 1, fontStyle: 'italic' },
  reply: { borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: spacing.medium, paddingVertical: 14, backgroundColor: colors.background },
});

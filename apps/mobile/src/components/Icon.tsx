import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { colors } from '../theme';

const symbols = {
  home: { ios: 'house.fill', android: 'home' },
  journey: { ios: 'map.fill', android: 'map' },
  book: { ios: 'book.fill', android: 'menu_book' },
  profile: { ios: 'person.crop.circle.fill', android: 'account_circle' },
  shield: { ios: 'shield.lefthalf.filled', android: 'shield' },
  star: { ios: 'star.fill', android: 'star' },
  check: { ios: 'checkmark', android: 'check' },
  lock: { ios: 'lock.fill', android: 'lock' },
  arrow: { ios: 'arrow.right', android: 'arrow_forward' },
  back: { ios: 'arrow.left', android: 'arrow_back' },
  clock: { ios: 'clock', android: 'schedule' },
  person: { ios: 'person.fill', android: 'person' },
  phone: { ios: 'phone.fill', android: 'call' },
  phoneDown: { ios: 'phone.down.fill', android: 'call_end' },
  mail: { ios: 'envelope.fill', android: 'mail' },
  info: { ios: 'info.circle', android: 'info' },} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof symbols;

export function Icon({ name, color = colors.primary, size = 26 }: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  return (
    <SymbolView
      // Na web, o Expo usa os mesmos símbolos do Android.
      name={{ ...symbols[name], web: symbols[name].android }}
      tintColor={color}
      size={size}
      style={{ width: size, height: size }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

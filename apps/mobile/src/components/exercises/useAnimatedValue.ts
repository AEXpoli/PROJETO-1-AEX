import { useState } from 'react';
import { Animated } from 'react-native';

/** Igual ao useAnimatedValue do React Native, que não existe na versão web (react-native-web). */
export function useAnimatedValue(initialValue: number): Animated.Value {
  const [value] = useState(() => new Animated.Value(initialValue));
  return value;
}

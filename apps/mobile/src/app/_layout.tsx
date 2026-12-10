import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProgressProvider } from '../progression/ProgressProvider';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { colors } from '../theme';

function SessionRoutes() {
  const { state } = useAuth();
  const stack = <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
    <Stack.Screen name="auth" />
    <Stack.Protected guard={state.status === 'ready'}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="exercicio/[id]" />
      <Stack.Screen name="atividade/[id]" />
      <Stack.Screen name="conclusao/[id]" />
    </Stack.Protected>
  </Stack>;
  return state.status === 'ready'
    ? <ProgressProvider key={state.userId} participantId={state.userId}>{stack}</ProgressProvider>
    : stack;
}

/** No navegador do computador, o app fica com largura de celular, centralizado. */
function WebFrame({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== 'web') return children;
  return <View style={styles.page}><View style={styles.phone}>{children}</View></View>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
      <StatusBar style="dark" />
      {/* Transições estáticas também respeitam a preferência de redução de movimento. */}
      <WebFrame><SessionRoutes /></WebFrame>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.track },
  phone: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: colors.background, overflow: 'hidden' },
});

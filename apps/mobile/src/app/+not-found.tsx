import { Redirect } from 'expo-router';

/** Endereço desconhecido dentro do app: volta para o início do próprio app, nunca para fora dele. */
export default function NotFound() {
  return <Redirect href="/" />;
}

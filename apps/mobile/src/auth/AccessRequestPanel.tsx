import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Text, View } from 'react-native';
import type { AccessRequestOptions } from '@aex/types';
import { Button, Card } from '../components/ui';
import { colors, textStyles } from '../theme';
import { useAuth } from './AuthProvider';
import { requestMessages, type AccessOptionsResult } from './accessRequests';

const day = (value: string) => new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Shown while the account has no membership: lets the person ask an institution for access. */
export function AccessRequestPanel({ busy }: { busy: boolean }) {
  const { accessOptions, requestAccess } = useAuth();
  const [options, setOptions] = useState<AccessRequestOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  const apply = useCallback((result: AccessOptionsResult) => {
    if (result.status === 'ok') setOptions(result.options);
    else setMessage(result.status === 'session' ? requestMessages.session : 'Não foi possível consultar as instituições. Toque em Verificar novamente.');
    setLoading(false);
  }, []);
  useEffect(() => {
    let active = true;
    void accessOptions().then(result => { if (active) apply(result); });
    return () => { active = false; };
  }, [accessOptions, apply]);
  useEffect(() => { if (message) AccessibilityInfo.announceForAccessibility(message); }, [message]);

  async function ask(id: string) {
    if (sending) return;
    setSending(true); setMessage('');
    const outcome = await requestAccess(id);
    if (outcome === 'sent') setMessage('Pedido enviado. A instituição vai analisar e liberar seu acesso.');
    else setMessage(requestMessages[outcome]);
    apply(await accessOptions());
    setSending(false);
  }

  if (loading && !options) return <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Consultando instituições" />;
  const pending = options?.requests.filter(request => request.status === 'pending') ?? [];
  const rejected = options?.requests.filter(request => request.status === 'rejected') ?? [];
  const available = options?.organizations.filter(org => !pending.some(request => request.organizationId === org.id)) ?? [];

  return <View style={{ gap: 16 }}>
    {pending.map(request => <Card key={request.id} tone="gold">
      <Text style={textStyles.body}>Pedido enviado para <Text style={{ fontWeight: '700' }}>{request.organizationName}</Text> em {day(request.createdAt)}.</Text>
      <Text style={textStyles.detail}>Quando a instituição aprovar, toque em Verificar novamente.</Text>
    </Card>)}
    {rejected.map(request => <Card key={request.id}>
      <Text style={textStyles.body}>O pedido para {request.organizationName} não foi aprovado. Se achar que foi um engano, fale com a instituição.</Text>
    </Card>)}
    {options && pending.length === 0 && available.length > 0 ?
      <Text style={textStyles.body}>Escolha a instituição que vai acompanhar suas atividades:</Text> : null}
    {available.map(org => <Button key={org.id} label={`Pedir acesso a ${org.name}`} hint="Envia seu nome e e-mail para a instituição aprovar"
      onPress={() => { void ask(org.id); }} secondary={pending.length > 0} disabled={busy || sending} />)}
    {options && !pending.length && !available.length ?
      <Text style={textStyles.detail}>Nenhuma instituição disponível no momento. Peça ajuda à equipe responsável.</Text> : null}
    {sending ? <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Enviando pedido" /> : null}
    {message ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={textStyles.body}>{message}</Text> : null}
  </View>;
}

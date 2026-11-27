# Exercícios com a API — Etapa 5.8

O mobile usa a API NestJS para conteúdos, avaliação, histórico, progresso e
conquistas. Os mocks da Fase 4 permanecem como fixtures dos testes antigos, mas
não são carregados pelo serviço do aplicativo. Nenhum progresso demonstrativo
é importado para a conta. Backend, banco e painel administrativo não foram alterados.

## Fluxo

Depois do login existente, `GET /me` confirma perfil e vínculo institucional.
Cada requisição educativa obtém o token atual do Supabase Auth e envia
`Authorization: Bearer <access_token>`. A API continua responsável por verificar
identidade, disponibilidade e autorização. Respostas 401 levam ao login; 403
levam ao estado de acesso indisponível. Falhas de rede permitem tentar novamente.

| Endpoint | Uso |
| --- | --- |
| `GET /modules` | Catálogo e jornada |
| `GET /modules/:id` | Detalhes do módulo |
| `GET /modules/:id/exercises` | Exercícios disponíveis no módulo |
| `GET /exercises/:id` | Conteúdo atualizado ao abrir uma prática |
| `POST /exercises/:id/attempts` | Registrar alternativa e receber avaliação |
| `GET /me/attempts` | Histórico próprio e retomada de feedback |
| `GET /me/progress` | Conclusões, pontos e resumo por módulo |
| `GET /me/achievements` | Conquistas retornadas pelo backend |

As respostas são validadas pelos schemas existentes em `@aex/validation`, com
tipos compartilhados em `@aex/types/training`. O POST envia somente
`{ id, selectedOptionId }`: não envia usuário, organização, acerto, pontos ou
conquistas. O catálogo não contém gabaritos. A explicação educativa e o resultado
mostrados após confirmar vêm da resposta do servidor.

O formato atual do banco guarda o cenário como texto. Um adaptador de apresentação
usa esse texto nas mesmas cenas de SMS, link e ligação; seus rótulos visuais e a
estimativa de cinco minutos não participam de avaliação nem pontuação. As
animações, os controles acessíveis e a preferência de redução de movimento são
preservados. As telas de início, atividades, jornada e perfil oferecem atualização
manual e avisos de ausência de conteúdo ou falha de conexão.

## Retomada e persistência

Antes do POST, o app grava no SecureStore somente UUID da tentativa, exercício e
alternativa. A chave inclui o participante e o exercício. O UUID é gerado com
`expo-crypto`, na versão compatível com o SDK instalado. Duplos toques são
serializados e reenvios conservam o UUID. Nenhuma resposta é avaliada offline.

Se a rede cair depois da gravação no banco, o servidor reconhece o mesmo UUID.
Após reiniciar, a escolha pendente reaparece; confirmar recupera o resultado do
histórico já carregado ou reenvia a mesma solicitação. Enquanto a confirmação for
incerta, a alternativa fica bloqueada. Uma rejeição definitiva HTTP 400 libera a
escolha; conflitos, timeouts e erros de conexão preservam o identificador.

O POST já conclui a atividade e concede recompensas atomicamente no backend.
**Continuar** atualiza os dados e remove a solicitação local reconhecida; não
grava uma segunda conclusão. Uma nova prática intencional recebe outro UUID e
preserva o histórico; os pontos continuam sendo definidos pelo servidor.
Fechar o app ou trocar de conta não transfere pendências entre participantes.
Progresso, resultados e conquistas são consultados novamente ao restaurar a sessão.

Não apague os dados do aplicativo/SecureStore durante um envio incerto: isso
remove a chave necessária para recuperar exatamente aquela solicitação. O
histórico já confirmado permanece no servidor. Não há fila de envio automático
offline nem sincronização de resultados mockados.

## Testar no Expo Go

1. Preencha `apps/mobile/.env` a partir de `.env.example`. Configure
   `EXPO_PUBLIC_API_URL=http://IP_LAN_DO_COMPUTADOR:3002`; obtenha o IPv4 com
   `ipconfig`. O celular e o computador devem estar na mesma rede, com a porta
   acessível. `localhost` no celular aponta para o próprio celular. Em produção,
   use HTTPS. Use somente a chave pública `sb_publishable_` no mobile.
2. A API precisa do `.env` de backend já configurado nas etapas anteriores, do
   esquema/migrações da Etapa 5.5 e de conteúdos publicados. Se o ambiente estiver
   vazio, o seed versionado `supabase/seeds/educational_demo.sql` da Etapa 5.4
   contém as três situações fictícias. Esta etapa não aplicou seeds nem migrações.
3. Use uma conta com e-mail confirmado quando exigido, perfil e vínculo válido
   liberados pela instituição. O procedimento existente está em [AUTH.md](AUTH.md).
4. Na raiz, execute em terminais separados:

   ```sh
   npm run dev --workspace=@aex/api
   npm run dev --workspace=@aex/mobile -- --lan
   ```

   Em checkout novo, os pacotes compartilhados precisam estar compilados conforme
   o fluxo do monorepo (`npm run build:packages`). Use Expo Go compatível com o
   SDK 58 instalado e abra o QR code. Reinicie o Expo se alterar o `.env`.
5. Entre, abra um módulo, responda uma atividade e confira feedback, explicação,
   pontos, conquistas e histórico no perfil. Pratique novamente com outra
   alternativa: o histórico deve crescer sem duplicar a recompensa de conclusão.
6. Feche e reabra o app. Confira o mesmo progresso. Desligue o Wi-Fi durante um
   envio, restabeleça a conexão e confirme a escolha pendente: deve haver somente
   uma tentativa para aquele envio. Teste também atualização sem conexão,
   conteúdo vazio e logout/troca de conta. Sem vínculo válido, a jornada fica
   bloqueada pelo fluxo de autenticação existente.

## Validação desta entrega

Os testes `test:training-api` usam transporte HTTP simulado e armazenamento em
memória. Cobrem os contratos, resultados corretos/incorretos do servidor,
progresso/conquistas, reinício, idempotência, falhas de rede, sessão, isolamento,
rejeição de alternativa e ausência de gabaritos no catálogo. Não são testes em
aparelho nem uma execução contra o Supabase remoto.

Resultado: 18 testes de integração e 21 testes de autenticação aprovados. Lint
aprovado nos arquivos alterados. O teste em dispositivo físico fica pendente.

```sh
npm run test:training-api --workspace=@aex/mobile
npm run test:auth --workspace=@aex/mobile
npm run typecheck --workspace=@aex/mobile
```

O typecheck continua bloqueado pelas declarações de Expo Router/React Native,
pelas asserções em `test-types/dependencies.ts` e por `MessageEvent` em
`expo-linking`. Os bloqueios de dependências já constam em
[`docs/validation.md`](../../docs/validation.md). Não foram desabilitadas regras
de TypeScript nem alterada a matriz de versões para contornar isso.
Ainda é necessário validar rede real, animações e acessibilidade no Expo Go.

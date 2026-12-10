# Relatórios administrativos — Etapa 5.9

> Atualização em 01/12/2026: a migração descrita neste documento já foi aplicada no projeto remoto. Os arquivos locais foram renomeados para as versões geradas pelo Supabase, sem reescrever o histórico interno remoto. As instruções de aplicação abaixo permanecem como referência para outros ambientes.

As páginas `/`, `/participantes`, `/resultados` e `/simulacoes` consultam a API
NestJS. Os componentes, gráficos, tabelas e estilos existentes foram preservados.
Resultados acrescenta uma tabela por módulo e um histórico com filtros por
participante/exercício e páginas de 50 respostas.

## Configuração e execução

No `apps/admin/.env.local` existente, mantenha a configuração de Auth da Etapa
5.7 e configure:

```dotenv
API_URL=http://localhost:3002
ADMIN_SITE_URL=http://localhost:3001
ADMIN_DATA_MODE=real
```

`real` é o padrão, inclusive sem a variável. `ADMIN_DATA_MODE=demo` habilita
somente as fixtures, com identificação explícita no painel. Ambos os modos
exigem login e autorização administrativa. Erros do backend nunca acionam
fallback para dados fictícios. Valores diferentes de `real`/`demo` são rejeitados.
Reinicie o servidor Next ao mudar a configuração.

O navegador mantém a sessão pelo fluxo SSR existente. O servidor Next consulta
`GET /me`, valida a organização selecionada e encaminha somente o access token
às rotas de relatórios. A chave secret/service_role continua exclusivamente na
API; não adicione essa chave às variáveis do admin. As consultas usam `no-store`.

### Migração necessária

Foi criada com a CLI instalada **3.1.0**:

`supabase/migrations/20261201212914_aex_admin_reporting.sql`

Ela acrescenta somente a função de leitura `aex_admin_read`. Não recria tabelas,
não modifica resultados históricos, não preenche organizações retroativamente,
não abre SELECT aos clientes públicos e não desabilita RLS. A função é
`SECURITY INVOKER`, com execução revogada de PUBLIC/anon/authenticated e permitida
somente a service_role. O NestJS valida a identidade e a função revalida o papel
admin na organização dentro do snapshot da consulta.

A migração foi testada em PostgreSQL local via PGlite; **não foi aplicada ao
Supabase remoto nesta entrega**. Antes de usar o modo real, confira o histórico e
o dry-run na raiz:

```sh
npm run db:history
npm run db:dry-run
```

Confira se a lista pendente corresponde ao que deseja aplicar, preservando o
histórico das etapas anteriores. A CLI instalada documenta a aplicação com:

```sh
npm run supabase -- db push --remote=iskobkikhtwamsdhsscn --skip-vault
```

Esse último comando **altera o banco remoto** após a confirmação da CLI. Não use
reset, não recrie tabelas e não aplique seeds de participantes para esta etapa.
Sem a função, a API devolve indisponibilidade e o painel mostra erro com opção
de tentar novamente.

Com a migração aplicada, execute em terminais separados:

```sh
npm run dev --workspace=@aex/api
npm run dev --workspace=@aex/admin
```

Abra `http://localhost:3001/login` e entre com uma conta administrativa já
provisionada. Em um checkout novo, compile antes os contratos compartilhados
com `npm run build:packages`, conforme o fluxo existente do monorepo.

## Endpoints

| Rota | Conteúdo |
| --- | --- |
| `GET /organizations/:organizationId/admin/report` | Participantes, catálogo, indicadores gerais, progresso individual e desempenho por exercício/módulo |
| `GET /organizations/:organizationId/admin/results` | Histórico paginado; aceita `participantId`, `exerciseId` e `page` (padrão 1) |

Essas duas rotas atendem às telas existentes sem criar endpoints redundantes.
Todas exigem token válido e `RequireOrganization('admin')`. O controller usa a
organização validada pelo guard, não um campo de identidade/papel enviado pelo
cliente. O histórico rejeita parâmetros extras e UUIDs/páginas inválidos.
Consultar um participante sem vínculo na organização devolve 404. Consultar
outra organização sem ser administrador nela devolve 403.

A API expõe somente os campos usados pelo painel. Não retorna e-mails,
metadados de autenticação, chaves, gabaritos do catálogo nem o JSON completo do
resultado. O histórico mostra a alternativa selecionada e se a resposta foi
correta, sem expor a alternativa correta de exercícios ainda não respondidos.

## Regra de privacidade

- A lista contém somente vínculos atuais com papel `participant` na organização
  consultada. Administradores não entram como participantes nesse vínculo.
- Práticas livres (`assignment_id IS NULL`) entram somente quando o participante
  possui um único vínculo organizacional atual e ele corresponde à organização
  consultada. A contagem de vínculos considera todos os papéis.
- Se houver múltiplos vínculos, as práticas livres ficam fora dos relatórios de
  todas essas instituições. O esquema atual não guarda um contexto explícito
  para essas respostas; esta etapa não inventa esse contexto nem modifica o mobile.
- Campanhas são incluídas somente se a atribuição pertence à organização
  consultada e ao mesmo participante, que ainda precisa ter vínculo válido nela.
- A política é aplicada na consulta chamada pelo NestJS, antes da agregação ou
  paginação. Filtrar tabelas no frontend não concede acesso. Não há atualização,
  associação retroativa ou migração de resultados antigos.

Os totais do painel podem ser menores que os do perfil pessoal do mobile: o
perfil é pessoal e o painel considera apenas o recorte institucional autorizado.

## Indicadores

- Quantidade de participantes e de participantes com respostas.
- Respostas corretas/incorretas, incluindo repetições, e percentual de acertos
  arredondado para uma casa decimal. Sem respostas, a API retorna `null` e o
  painel exibe “—”.
- Atividades concluídas por pares distintos de participante/exercício.
  Reenvios idempotentes e novas práticas não duplicam essa quantidade.
- Progresso individual e situação: não iniciado, em andamento ou concluído.
- Desempenho por exercício e módulo, com participantes e atividades concluídas.
- Histórico ordenado por data e ID, com paginação e filtros combináveis.

O progresso é calculado a partir das tentativas autorizadas, e não copiando o
total pessoal de `learning_progress`, que poderia incluir outra instituição.
O POST da Etapa 5.5 já conclui a atividade de forma transacional. O denominador
individual inclui os exercícios publicados e conteúdos retirados do catálogo
que a própria pessoa já respondeu no recorte permitido. Conteúdo histórico de
outra organização não amplia esse catálogo. Turmas não existem no esquema atual
e são apresentadas como “—”, sem inventar agrupamentos.

A função SQL usa um snapshot consistente por chamada e agrega antes de retornar
JSON; os totais não dependem do limite padrão de linhas do Data API. O histórico
retorna 50 registros por página. As páginas consultam dados atuais: se novas
respostas entrarem entre navegações, a paginação por deslocamento pode mudar.
Os filtros do histórico não alteram os indicadores gerais, conforme indicado na
interface.

## Validação direcionada

- API HTTP/NestJS com SDK Supabase e transporte simulado: 11 testes.
- SQL executado em PostgreSQL/PGlite com as migrações versionadas: 9 testes,
  incluindo métricas com 1.051 respostas, isolamento de campanhas, múltiplos
  vínculos, histórico preservado, revogação e privilégios da função/tabelas.
- Admin: 11 testes das fixtures, 7 da integração e 11 da autenticação.
- Typecheck da API e do admin; lint dos arquivos alterados e contratos envolvidos.

Resultado final: **49 testes aprovados**, typechecks e lint aprovados. O arquivo
gerado `next-env.d.ts` foi preservado no formato original de desenvolvimento.

```sh
npm run test:reporting --workspace=@aex/api
npm run test:admin --workspace=@aex/admin
npm run test:reporting --workspace=@aex/admin
npm run test:auth --workspace=@aex/admin
npm run typecheck --workspace=@aex/api
npm run typecheck --workspace=@aex/admin
```

Os testes não acessam contas reais nem o banco remoto. Para validar no navegador,
após aplicar a migração:

1. Entre como admin, selecione a organização e visite as quatro páginas.
2. Envie respostas pelo mobile com um participante de vínculo único. Recarregue
   o painel: respostas e acertos/erros devem crescer; repetir um exercício não
   deve aumentar a quantidade de atividades únicas concluídas.
3. Abra o histórico pelos links da tabela de participantes/exercícios e confira
   filtros e paginação. Uma organização sem registros deve mostrar estados vazios.
4. Confirme que um participante não acessa o painel nem suas rotas administrativas.
   Um admin sem vínculo na organização solicitada deve receber 403 na API.
5. Para uma conta de teste com múltiplos vínculos, práticas livres não devem
   aparecer; cada campanha deve permanecer exclusivamente na instituição de origem.
6. Interrompa a API e recarregue: deve aparecer erro e nova tentativa, nunca mocks.
   Sessão expirada leva ao login; permissão revogada leva ao acesso não autorizado.

Pendências de ambiente: aplicação da migração remota e verificação manual com
sessões/participantes autorizados no navegador. Não houve commit, push ou PR.

Referência consultada para execução e privilégios das funções:
[Supabase — Database Functions](https://supabase.com/docs/guides/database/functions).

# AEX — Simulador Antifraude

**Grupo G9 · Projeto acadêmico de extensão · 2026**

Supervisor indicado na proposta original — Prof. Paulo Cugnasca

O AEX permite praticar decisões diante de possíveis golpes. Se um suposto familiar pede um Pix de um número novo, por exemplo, o participante pode escolher como agir e entender por que vale a pena confirmar o pedido por outro canal. O painel ajuda o educador a identificar temas que o grupo precisa retomar.

**Situação da entrega em 16/12/2026.** A versão de referência é `feat/vercel-services` (`b5e4e0f`). O cadastro, os exercícios e os relatórios têm integração com a API. Há registro de um teste com o Supabase remoto e configuração para hospedagem na Vercel. O aceite das interfaces em conjunto e a publicação dessa versão ainda precisam de confirmação.

## Sumário

1. [Proposta e motivação](#1-proposta-e-motivação)
2. [Público e acessibilidade](#2-público-e-acessibilidade)
3. [Objetivos e avaliação](#3-objetivos-e-avaliação)
4. [Equipe](#4-equipe)
5. [Uso da plataforma](#5-uso-da-plataforma)
6. [Fases e sprints](#6-fases-e-sprints)
7. [Arquitetura e tecnologias](#7-arquitetura-e-tecnologias)
8. [Estrutura do repositório](#8-estrutura-do-repositório)
9. [API, banco e permissões](#9-api-banco-e-permissões)
10. [Execução local](#10-execução-local)
11. [Hospedagem](#11-hospedagem)
12. [Testes e validações registradas](#12-testes-e-validações-registradas)
13. [Equipe e horas de desenvolvimento](#13-equipe-e-horas-de-desenvolvimento)
14. [Situação atual e próximos passos](#14-situação-atual-e-próximos-passos)
15. [Documentação complementar](#15-documentação-complementar)

## 1. Proposta e motivação

A proposta **Prevenção de golpes e engenharia social voltada a grupos vulneráveis** parte de situações em que urgência, medo ou confiança em uma identidade conhecida dificultam a tomada de decisão. Uma mensagem com um benefício prestes a vencer e uma ligação de uma falsa central exploram pressões semelhantes em canais diferentes.

A equipe escolheu simulações curtas para que a pessoa possa errar, ler a explicação e tentar novamente sem sofrer prejuízo. Os cenários são fictícios. As atividades não realizam ligações, transferências nem pedem senhas bancárias. A KnowBe4 foi uma referência inicial para a combinação de treinamento e acompanhamento. O recorte do AEX é a educação digital em oficinas e instituições.

## 2. Público e acessibilidade

O público principal são pessoas idosas, em especial a partir de 60 anos, com diferentes níveis de familiaridade com mensagens, aplicativos bancários e serviços digitais. Familiares, cuidadores, educadores e facilitadores podem apoiar a prática.

A interface usa linguagem direta, botões grandes, feedback sem culpabilização e opção de reduzir movimentos. A proposta prevê telas a partir de 360 px, texto base de 18 px, alvos de pelo menos 44 px, contraste AA, navegação por teclado e leitores de tela. Esses são critérios de avaliação. A conformidade e a usabilidade com o público ainda precisam ser verificadas.

## 3. Objetivos e avaliação

O objetivo geral é desenvolver autonomia para reconhecer tentativas de fraude e escolher uma ação segura. Os objetivos específicos são exercitar a identificação de sinais de alerta, explicar as consequências de cada escolha, permitir repetição sem penalidade e orientar a revisão coletiva por tema.

Em uma oficina, propõe-se observar se a pessoa conclui a atividade sem ajuda, explica o motivo da escolha e identifica um canal confiável para confirmar a solicitação. A participação deve ser voluntária, com explicação prévia da simulação. As pontuações medem participação e não permitem diagnosticar vulnerabilidade individual.

## 4. Equipe

- Bruno Vinicius Rodrigues Barroso
- Ábner Effgen de Almeida
- Túlio Fogaça Panza

O [registro de dedicação](#13-equipe-e-horas-de-desenvolvimento) diferencia as horas informadas da distribuição proposta para revisão.

## 5. Uso da plataforma

### Participante

1. Crie a conta com nome, e-mail e senha. Confirme o e-mail quando solicitado ou entre com uma conta existente.
2. Se ainda não houver vínculo, escolha a instituição e peça acesso. Após a aprovação, toque em **Verificar novamente**.
3. Abra a jornada, escolha um módulo e responda a um cenário de conversa, SMS, e-mail ou ligação textual. A API só revela o resultado e a explicação depois da confirmação.
4. Consulte o progresso, o histórico e as conquistas. Cada exercício rende **10 pontos na primeira conclusão**, mesmo em caso de erro. Uma nova prática fica no histórico sem repetir a pontuação.

As conquistas são **Primeiro passo** pela primeira atividade, **Olhar atento** pela conclusão de uma atividade de phishing e **Mais preparado** pela conclusão de um módulo. Não há obrigação de manter uma sequência diária.

### Administração

O administrador entra pelo painel e seleciona uma organização autorizada. Em **Solicitações**, pode aprovar ou recusar pedidos. A aprovação registra perfil e vínculo de participante na mesma transação. O primeiro administrador é provisionado por um operador. Os demais podem ativar a conta por convite pessoal de uso único.

A visão geral destaca temas para retomar e progresso por módulo. **Participantes** e **Resultados** mostram atividades concluídas, acertos, erros, desempenho por exercício e histórico com filtros e páginas de 50 respostas. Uma pessoa que responde duas vezes ao mesmo exercício gera duas respostas e uma atividade concluída. Sem respostas, a taxa de acerto aparece como “—”.

Em **Simulações**, o assistente orienta a composição do cenário, pergunta, alternativas e explicações. O administrador confere a prévia e publica em um módulo existente. Arquivar retira a atividade da jornada e preserva respostas anteriores. **O catálogo é compartilhado entre instituições.** Publicar ou arquivar altera o conteúdo disponível para todos os participantes. Os resultados seguem as regras institucionais da seção 9.

## 6. Fases e sprints

O plano acadêmico previa levantamento e arquitetura em outubro, desenvolvimento em novembro e aplicação prática, avaliação e relatório em dezembro. A cronologia abaixo distingue o planejamento das entregas documentadas. Datas do Git indicam quando um trabalho foi registrado.

### Fases 1 a 3 — Da proposta à fundação

| Fase | Registro | Entrega e decisão |
| --- | --- | --- |
| 1 · Protótipo e análise | 13/10/2026 · `d985cc5` | Definição do público, requisitos e primeira versão web em HTML, CSS, JavaScript e Node.js. Falso familiar, SMS e falsa central demonstraram o fluxo. Um treinamento ativo, dados em `localStorage` e ausência de autenticação limitavam o uso entre dispositivos. |
| 2 · Planejamento arquitetural | Sem período autônomo confirmado | Planejamento de clientes separados, API central e persistência compartilhada. O plano de migração preservou a primeira entrega para comparação. |
| 3 · Fundação | Verificação documentada em 21/10 e registro no Git em 03/11 · `68e710e` | Criação dos espaços de trabalho npm, aplicações Expo, Next.js e NestJS, rota de saúde, pacotes compartilhados e padrões de TypeScript, ESLint e Prettier. O protótipo foi isolado em `examples/prototype`. |

### Fase 4 — Gamificação

| Etapa | Entrega registrada em 03/11/2026 |
| --- | --- |
| 4.1–4.3 · `c55deea` | Início, Jornada, Atividades e Perfil. Exercícios de SMS suspeito, links fraudulentos e falsa central bancária, confirmação da alternativa, explicações, animações e redução de movimento. |
| 4.4 · `60984f2` | Pontos por conclusão, barras de progresso e conquistas. |
| 4.5 · `d0294df` | Contratos de treinamento e persistência local para retomar a jornada demonstrativa. |
| 4.6 · `d0b8e2b` | Painel profissional com gráficos, tabelas, filtros e dados fictícios independentes do aplicativo. |

### Fase 5 — Backend e integração

| Etapa | Entrega |
| --- | --- |
| 5.1 | Reaproveitamento da fundação. Não há validação separada registrada para essa subetapa. |
| 5.2–5.3 · 10/11 | Serviço Supabase, histórico SQL, validação da identidade, permissões por organização, perfil e provisionamento inicial. |
| 5.4–5.5 · 10 e 11/11 | Leitura do catálogo publicado, dados educativos fictícios, avaliação no servidor e registro transacional de tentativas, progresso e recompensas. |
| 5.6–5.7 · 11/11 | Cadastro, login, recuperação de senha e sessão do participante. Login, convite, ativação e sessão administrativa no servidor. |
| 5.8 · 27/11 | Aplicativo conectado à API, com retomada de envios interrompidos. O progresso demonstrativo não é importado para a conta. |
| 5.9 · 01/12 | Integração dos indicadores, participantes, simulações e resultados ao painel, com histórico paginado e isolamento institucional. |
| 5.10 · 01/12 | Validação integrada e registro das evidências e pendências da sprint. |

### Entregas posteriores e encerramento

- **02/12** — Solicitações de acesso, aprovação pelo painel, mais exercícios sobre WhatsApp e Pix, estados de carregamento, microinterações e explicações dos indicadores.
- **09/12** — Suporte ao Supabase local em desenvolvimento, módulo “Golpe ou não?”, apresentação por canal, ajustes de compilação para TypeScript 6 e configuração de serviços na Vercel.
- **10/12** — Temas para revisão, progresso por módulo, assistente de autoria com prévia e arquivamento, versão web do participante e correção da navegação para permanecer em `/app`.

A equipe não registrou uma nova numeração de fase para esse conjunto. A revisão documental de encerramento toma a versão de 10/12 como referência.

## 7. Arquitetura e tecnologias

O protótipo guardava os resultados no navegador que o executava. Para que um educador pudesse acompanhar respostas enviadas de outros aparelhos, o projeto passou a centralizar as decisões e a persistência no servidor.

```mermaid
flowchart TD
    P["Participante · Expo no celular ou navegador"]
    A["Administração · Next.js"]
    S["Supabase Auth"]
    N["API NestJS"]
    D[("Supabase PostgreSQL")]
    P -->|Cadastro e sessão| S
    A -->|Login e ativação| S
    P -->|Token e escolha| N
    A -->|Token e organização| N
    N -->|Valida identidade| S
    N -->|Consultas e funções SQL| D
```

- **Monorepo e TypeScript.** npm Workspaces e Turborepo coordenam as aplicações. Tipos e esquemas Zod compartilhados reduzem divergências entre formulários, API e respostas.
- **React Native e Expo.** A jornada prioriza o celular, com navegação por Expo Router. A adaptação web reutiliza as telas e separa armazenamento, links e histórico de navegação por plataforma.
- **Next.js.** A administração privilegia tabelas, filtros e formulários. O servidor gerencia a sessão com cookies e consulta a API em nome do administrador.
- **NestJS.** Módulos e verificações de acesso reutilizáveis concentram as regras de negócio. A mesma avaliação vale para o celular e para a versão web.
- **Supabase Auth e PostgreSQL.** A autenticação fornece a identidade. O SDK do Supabase e funções SQL versionadas atendem às consultas e transações sem Prisma. O banco é a fonte dos resultados reais.
- **Transição dos dados.** A equipe primeiro validou as interfaces com dados de demonstração. Hoje o painel usa dados reais por padrão. `ADMIN_DATA_MODE=demo` ativa explicitamente a demonstração autenticada, sem publicação de exercícios. Falhas da API não acionam dados fictícios.

## 8. Estrutura do repositório

| Caminho | Responsabilidade |
| --- | --- |
| [apps/mobile](apps/mobile) | Jornada, autenticação, exercícios, serviços e adaptação web |
| [apps/admin](apps/admin) | Painel, solicitações, autoria de conteúdo e relatórios |
| [apps/api](apps/api) | API NestJS, autorização e integração com o Supabase |
| [packages/types](packages/types) e [packages/validation](packages/validation) | Contratos e validação de dados |
| [packages/config](packages/config) | Configurações compartilhadas de desenvolvimento |
| [supabase/migrations](supabase/migrations) e [supabase/seeds](supabase/seeds) | Histórico SQL e conteúdos educativos fictícios |
| [examples/prototype](examples/prototype) | Primeira aplicação web preservada |
| [docs](docs) e [scripts](scripts) | Documentos históricos e ferramentas de apoio |
| [vercel.json](vercel.json) | Serviços, comandos de compilação e roteamento |

## 9. API, banco e permissões

### Rotas principais

Os caminhos abaixo são relativos à base da API. Nas rotas institucionais, `:org` representa o UUID da organização. A API valida o token de acesso enviado no cabeçalho `Authorization` com o esquema `Bearer` e verifica o vínculo exigido para cada operação.

| Área | Métodos e caminhos |
| --- | --- |
| Saúde pública e perfil autenticado | `GET /health/live`, `GET /me` |
| Catálogo publicado | `GET /modules`, `GET /modules/:id`, `GET /modules/:id/exercises`, `GET /exercises/:id` |
| Resposta e histórico pessoal | `POST /exercises/:id/attempts`, `GET /me/attempts`, `GET /me/progress`, `GET /me/achievements` |
| Pedido de acesso | `GET` e `POST /me/access-requests` |
| Decisão institucional | `GET /organizations/:org/access-requests` e `POST` no caminho acrescido de `/:requestId/approve` ou `/:requestId/reject` |
| Administração e convites | `GET /organizations/:org/admin-access`, `POST /organizations/:org/admin-invitations`, `POST /admin-invitations/:id/accept` |
| Relatórios | `GET /organizations/:org/admin/report` e `GET /organizations/:org/admin/results` |
| Autoria | `POST /organizations/:org/admin/exercises` e `POST /organizations/:org/admin/exercises/:exerciseId/archive` |

### Como uma resposta chega ao painel

1. A API lê `learning_modules`, `exercises` e `exercise_options` e entrega apenas conteúdo publicado, sem gabarito ou explicações antecipadas.
2. O aplicativo envia `id` da tentativa e `selectedOptionId`. Pode informar `assignmentId` quando houver atribuição. O servidor determina o participante, confere o exercício, a alternativa e o contexto e calcula o resultado.
3. Uma transação registra `exercise_attempts`, atualiza `learning_progress` e concede conquistas de `achievements` em `user_achievements`. Se a conexão cair, reenviar a mesma escolha com o mesmo identificador recupera a tentativa. Uma nova prática usa outro identificador.
4. O aplicativo apresenta a explicação. O painel calcula seus indicadores a partir das tentativas autorizadas. O percentual de acertos inclui repetições. O progresso conta pares distintos de participante e exercício.

### Identidade e isolamento

- `profiles`, `organizations` e `organization_members` separam perfil, instituição e papel. A permissão vem do vínculo atual. O cliente não concede papéis por formulário ou metadados. Uma conta confirmada sem vínculo pode consultar instituições e solicitar acesso, mas não tem acesso ao treinamento.
- As solicitações ficam em `access_requests`. Somente um administrador da instituição pode decidir. O convite administrativo verifica emissor, destinatário, validade e uso único. Não há cadastro público de administradores.
- A função `aex_admin_read` revalida o administrador e filtra os dados antes da agregação. Uma prática livre só aparece para a instituição se o participante tiver um único vínculo atual, contando todos os papéis. Com múltiplos vínculos, ela fica fora dos relatórios institucionais. Nenhuma organização é atribuída retroativamente.
- Em campanhas, `campaign_assignments` deve corresponder ao participante e à organização de origem. O total pessoal pode superar o do painel. A existência das tabelas de campanhas não implica uma interface completa de gestão.
- As tabelas usam segurança por linha (RLS) e restrições de acesso direto. A chave privilegiada e as operações SQL restritas ficam no backend. O aplicativo nativo usa armazenamento seguro para a sessão. A versão web do participante usa o armazenamento local do site. Em aparelhos compartilhados, encerre a sessão ao terminar.

## 10. Execução local

### Preparar o ambiente

Use Node.js 22 a partir de 22.14.0 e npm 10 a partir de 10.9.2. Em uma cópia nova, execute na raiz do projeto.

```sh
npm ci
npm run build:packages
```

Copie cada modelo para o destino indicado se o arquivo ainda não existir. No PowerShell, use `npm.cmd` se necessário.

| Modelo e destino | Variáveis |
| --- | --- |
| [API](apps/api/.env.example) → `apps/api/.env` | `PORT=3002`, `API_PREFIX` vazio, `ADMIN_SITE_URL=http://localhost:3001`, `SUPABASE_URL` e `SUPABASE_SECRET_KEY` |
| [Painel](apps/admin/.env.example) → `apps/admin/.env.local` | `API_URL=http://localhost:3002`, `ADMIN_SITE_URL=http://localhost:3001`, `ADMIN_DATA_MODE=real`, `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| [Participante](apps/mobile/.env.example) → `apps/mobile/.env` | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |

Use o mesmo projeto Supabase nas três aplicações. As variáveis públicas recebem apenas a URL e a chave publicável. Não versione arquivos de ambiente preenchidos. Para o Expo Go, use o IPv4 do computador na rede local, por exemplo `http://192.168.1.10:3002`. Celular e computador devem estar na mesma rede e a porta precisa estar acessível.

### Preparar banco e autenticação

1. Use um ambiente Supabase com o [histórico SQL](supabase/migrations) compatível. Em desenvolvimento, há suporte ao Supabase local com Docker e `npm run supabase -- start`. A [configuração local](supabase/config.toml) lista as três cargas educativas em ordem. Em ambiente hospedado, confira o histórico antes de qualquer aplicação. Os atalhos `db:history` e `db:dry-run` da raiz apontam para o projeto remoto do grupo.
2. Configure o provedor de e-mail, um remetente autorizado e as URLs de retorno no Supabase Auth. Para o painel local, autorize `http://localhost:3001/auth/callback` e `http://localhost:3001/auth/confirm?invitation_id=*`. Configure o [modelo de convite](apps/admin/AUTH.md). Para o Expo Go, acrescente `/--/auth/callback` à URL exibida no terminal. O aplicativo instalado usa `aex://auth/callback`. Consulte o [guia de autenticação do participante](apps/mobile/AUTH.md).
3. Garanta que exista uma organização e uma conta confirmada para o primeiro administrador. Um operador pode testar o provisionamento com o comando abaixo. Substitua os identificadores e o nome. Depois de conferir a prévia, repita com `--apply`. As cargas educativas não criam usuários.

```sh
npm run provision:user --workspace=@aex/api -- --user-id UUID_USUARIO --organization-id UUID_ORGANIZACAO --display-name "Nome" --role admin
```

### Iniciar e verificar

Abra três terminais na raiz, um para cada comando, nesta ordem.

```sh
npm run dev --workspace=@aex/api
npm run dev --workspace=@aex/admin
npm run dev --workspace=@aex/mobile -- --lan
```

Verifique `http://localhost:3002/health/live`, abra `http://localhost:3001/login` e leia o QR do Expo Go. O comando `npm run check:supabase --workspace=@aex/api` verifica a conexão da API com o banco. A rota de saúde sozinha confirma apenas que o processo responde.

Para reproduzir o fluxo, cadastre um participante, solicite o vínculo e aprove-o em `/solicitacoes`. Revalide o acesso no aplicativo, responda a uma atividade e confira o resultado no painel da mesma organização. Use uma conta de vínculo único para validar a prática livre. Para comparar com a primeira entrega, execute `npm run dev:prototype` e siga o [guia original](examples/prototype/README.md).

## 11. Hospedagem

O protótipo utilizava um servidor Node.js e dados locais. A configuração de entrega passou a reunir três serviços em um domínio na Vercel, mantendo o banco e a autenticação no Supabase.

| Caminho | Serviço e configuração |
| --- | --- |
| `/api/*` | NestJS com `API_PREFIX=api`. A chave secreta pertence apenas a esse serviço. |
| `/app` e `/app/*` | Versão web exportada pelo Expo. `npm run build:web --workspace=@aex/mobile` gera `dist/web/app`. A API padrão é `/api`. A reescrita permite abrir rotas internas e a navegação mantém o prefixo. |
| Demais caminhos | Painel Next.js, incluindo login e retorno da autenticação administrativa. |

Na publicação, use a origem HTTPS do painel em `ADMIN_SITE_URL` e a URL absoluta HTTPS da API terminada em `/api` em `API_URL`. O [arquivo da Vercel](vercel.json) também declara `API_INTERNAL_URL`, mas a [configuração do painel](apps/admin/src/auth/config.ts) ainda exige `API_URL`. Autorize os retornos HTTPS do painel e `/app/auth/callback` para o participante. A exportação incorpora as variáveis públicas durante a compilação. A configuração versionada não comprova implantação bem-sucedida.

## 12. Testes e validações registradas

Os resultados são históricos e se referem às versões indicadas. Suítes repetidas entre etapas não devem ser somadas como casos inéditos.

| Marco | Evidência e alcance |
| --- | --- |
| Fundação · 21/10 | [Registro técnico](docs/validation.md) com 8 arquivos do protótipo preservados, 23 testes, lint, compilações e 20 verificações do Expo Doctor aprovadas. A verificação de tipos do aplicativo registrou bloqueios. |
| Fase 4 | 18 testes de exercícios, 11 de progressão e 14 de serviço compõem os 43 casos do aplicativo. O painel registrou 11 testes. A persistência foi simulada, sem aceite visual em aparelho. |
| Fase 5.10 · 01/12 | 165 aprovações nas suítes selecionadas. API com 47 de tentativas, 20 de relatórios e 41 de autenticação e convites. Aplicativo com 21 de autenticação e 18 de integração. Painel com 11 de autenticação e 7 de relatórios. Transporte simulado nos clientes e PostgreSQL local via PGlite para os testes SQL. |
| Integração remota · 01/12 | Aplicação registrada das migrações de tentativas, convites e relatórios e da carga inicial com um módulo e três exercícios. Duas contas de demonstração autenticaram. A API gravou uma tentativa, registrou uma conclusão e 10 pontos, evitou duplicação no reenvio e apresentou a mesma resposta no relatório. Sem token retornou 401 e o participante em rota administrativa recebeu 403. |

Os testes de relatórios cobriram múltiplos vínculos, campanhas e acesso cruzado. As suítes de API também verificaram alternativas inválidas, rejeição de campos de resultado e preservação do histórico. O teste remoto não percorreu as telas do Expo Go e do navegador. Os resultados de 01/12 não certificam as alterações posteriores.

Para repetir verificações específicas, escolha apenas as suítes pertinentes ao fluxo em análise.

```sh
npm run test:attempts --workspace=@aex/api
npm run test:reporting --workspace=@aex/api
npm run test:access-requests --workspace=@aex/api
npm run test:auth --workspace=@aex/mobile
npm run test:training-api --workspace=@aex/mobile
npm run test:auth --workspace=@aex/admin
npm run test:reporting --workspace=@aex/admin
```

## 13. Equipe e horas de desenvolvimento

### Horas informadas

O [registro original](examples/prototype/README.md#5-registro-semanal-de-atividades-e-horas) e a [reprodução histórica](docs/registro-de-horas.md) descrevem a mesma semana. O lançamento foi contabilizado uma única vez. O detalhamento individual dessa semana ainda precisa ser fornecido pelos três integrantes.

| Semana/Período | Fase/Sprint | Atividades desenvolvidas | Bruno (h) | Ábner (h) | Túlio (h) | Total (h) |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 12 a 18/10/2026 | Fase 1 | Proposta, público-alvo, especificação e primeiro protótipo web | 2 | 2 | 2 | 6 |

| Integrante | Total de horas | Participação percentual |
| --- | ---: | ---: |
| Bruno Vinicius Rodrigues Barroso | 2 | 33,33% |
| Ábner Effgen de Almeida | 2 | 33,33% |
| Túlio Fogaça Panza | 2 | 33,33% |
| **Equipe** | **6** | **100%** |

Cada integrante representa um terço das horas conhecidas. A diferença de 0,01 ponto percentual na soma das linhas decorre do arredondamento. A previsão acadêmica original era de 60 horas por integrante e 180 horas para a equipe.

### Estimativas pendentes de confirmação

**Os valores abaixo são uma proposta para revisão, excluída dos totais registrados.** As semanas organizam temas para a equipe reconstruir o esforço humano. Os períodos sem marco datado são hipóteses de distribuição. A proposta reserva mais tempo para integração e menos para revisão, com divisão igual provisória por falta de apontamentos individuais. Não se inferiram horas por autoria, quantidade de commits ou duração de execuções automatizadas.

| Semana/Período em 2026 | Fase/Sprint | Atividades a conferir com a equipe | Bruno (h) | Ábner (h) | Túlio (h) | Total (h) |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 19 a 25/10 | Fases 2 e 3 | Planejamento, análise das limitações e verificação da fundação | 3 | 3 | 3 | 9 |
| 26/10 a 01/11 | Fase 3 | Organização dos pacotes e preparação da migração | 3 | 3 | 3 | 9 |
| 02 a 08/11 | Fases 3 e 4 | Fundação, jornada, exercícios, persistência e painel demonstrativo | 7 | 7 | 7 | 21 |
| 09 a 15/11 | Fase 5 · 5.2–5.7 | Banco, autenticação, catálogo, tentativas e acessos | 8 | 8 | 8 | 24 |
| 16 a 22/11 | Fase 5 · preparação da 5.8 | Revisão de contratos e preparação da integração do participante | 4 | 4 | 4 | 12 |
| 23 a 29/11 | Fase 5 · 5.8 | Integração do aplicativo e sincronização de resultados | 6 | 6 | 6 | 18 |
| 30/11 a 06/12 | Fase 5 · 5.9–5.10 e complementos | Relatórios, validação, solicitações e ampliação do catálogo | 7 | 7 | 7 | 21 |
| 07 a 13/12 | Entregas posteriores | Cenários, autoria, painel, versão web e hospedagem | 7 | 7 | 7 | 21 |
| 14 a 16/12 | Encerramento | Revisão das versões e documentação para entrega | 2 | 2 | 2 | 6 |
| **Estimativa adicional** | | | **47** | **47** | **47** | **141** |

Cada integrante deve revisar períodos, atividades, evidências e horas, inclusive semanas em que não participou. Ao confirmar uma linha, transfira apenas o esforço efetivo para a tabela de horas informadas, retire a estimativa correspondente e recalcule os percentuais. Não preencher lacunas com zero sem confirmação.

## 14. Situação atual e próximos passos

| Situação | Escopo |
| --- | --- |
| Disponível no código | Autenticação e recuperação de conta, pedidos de acesso, jornada gamificada, histórico, conquistas, relatórios institucionais, criação e arquivamento de exercícios e acesso web do participante. |
| Parcial | A autoria publica em módulos existentes e usa um catálogo global. A criação passa por rascunho, gravação de alternativas e publicação, com tentativa de limpeza em caso de falha. Não há transação única de autoria. Campanhas têm suporte no modelo e nas regras de resultados, sem gestão completa comprovada. |
| Dependente do ambiente | Conferir a migração de solicitações e as cargas adicionais no ambiente escolhido. Verificar configuração de e-mail, remetente, cotas e links de retorno. Houve bloqueios de envio de confirmação no serviço padrão. A ativação de SMTP próprio ainda precisa ser confirmada. |
| Aceite pendente | Verificar o fluxo completo em aparelho e navegador, inclusive cadastro, aprovação, retomada da sessão, recuperação, convite, autoria e reabertura de rotas em `/app`. Confirmar a implantação e os artefatos publicados. |
| Limitações técnicas | Persistem registros de erros de tipagem nas dependências de navegação do aplicativo. O painel usa `skipLibCheck` para declarações de dependências. Esses ajustes não certificam a compatibilidade de todas as versões. |
| Trabalhos futuros | Avaliar compreensão e autonomia com pessoas idosas, testar tecnologias assistivas, oferecer guia de incidentes, discutir catálogo por instituição e contexto explícito para práticas livres com múltiplos vínculos. |

Antes da entrega acadêmica, completar as horas individuais, identificar as evidências de avaliação em campo, se houver, e registrar o endereço publicado somente após verificá-lo.

## 15. Documentação complementar

- [Proposta acadêmica](docs/projeto-academico.md), [protótipo original](examples/prototype/README.md) e [registro histórico de horas](docs/registro-de-horas.md).
- [Arquitetura inicial](docs/architecture.md), [plano de migração](docs/migration-plan.md), [modelo de banco planejado](docs/database.md), [ambiente de desenvolvimento](docs/development.md), [versões](docs/versions.md) e [validações anteriores](docs/validation.md).
- [Configuração do Supabase](supabase/README.md), [autenticação da API](apps/api/AUTH.md), [solicitações](apps/api/ACCESS_REQUESTS.md), [catálogo](apps/api/CONTENT.md) e [tentativas e progresso](apps/api/ATTEMPTS.md).
- [Integração do aplicativo](apps/mobile/API.md), [autenticação móvel](apps/mobile/AUTH.md), [ativação administrativa](apps/admin/AUTH.md) e [relatórios](apps/admin/REPORTING.md).

Os documentos de cada etapa descrevem o estado da respectiva entrega. Para a situação consolidada, consulte as seções 12 a 14 deste README.

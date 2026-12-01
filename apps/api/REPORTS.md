# Relatório administrativo — Etapa 5.9

Substitui as fixtures do painel administrativo por dados reais da organização.

## Endpoint

`GET /organizations/:organizationId/admin/report` — exige `Authorization: Bearer <token>`
de um usuário com papel `admin` na organização (`@RequireOrganization('admin')`).
Responde `AdminReport` (`@aex/types`) com `source: "server"` e `Cache-Control: no-store`.

| Status | Situação |
| --- | --- |
| 400 | `organizationId` não é UUID |
| 401 | Token ausente ou inválido |
| 403 | Usuário sem vínculo ou sem papel admin na organização |
| 404 | Organização inexistente |
| 500 | Resposta do banco fora do contrato (validada por `adminReportSchema`) |
| 503 | Banco indisponível; detalhes nunca são expostos |

## Cálculo

A função `public.aex_admin_report(uuid)` (migração `20261201120000_aex_admin_report.sql`)
é somente leitura, `security invoker` e executável apenas por `service_role`.

- **Participantes:** membros com papel `participant` da organização. Administradores não aparecem.
  `group` recebe o nome da organização (não há turmas no schema atual).
- **Catálogo:** exercícios publicados em módulos publicados, mais exercícios arquivados que
  já tenham respostas desses participantes (o histórico não desaparece).
- **Regras iguais a `aex_learning_read`:** cada tentativa conclui a atividade; a primeira
  tentativa por exercício define acerto e pontos (10); taxas de acerto incluem repetições;
  sem respostas, `accuracy` é `null`.
- **Sem gabarito:** alternativas trazem só `id` e `label`; nada de `is_correct` ou explicações.

Limite conhecido: as tentativas não guardam a organização. Um participante vinculado a duas
organizações aparece com o mesmo histórico nos relatórios de ambas.

## Ativação

Aplique a migração no projeto Supabase remoto (ver [supabase/README.md](../../supabase/README.md)).
Sem ela, o endpoint responde 503 e o painel mostra a página de erro.

## Testes

```sh
npm run test:database --workspace=@aex/api   # PGlite: aplica as migrações e valida a função
npx jest test/reports.spec.ts                # em apps/api: HTTP, autorização e SDK Supabase
npm run test:admin --workspace=@aex/admin    # adaptador REST e formato das fixtures
```

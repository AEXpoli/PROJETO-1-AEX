# Solicitações de acesso

Substitui o provisionamento manual de participantes (`provision:user`) no dia a dia.
O fluxo de operador continua disponível para casos excepcionais e para o primeiro admin.

## Fluxo

1. A pessoa cria a conta no app e confirma o e-mail. Sem vínculo, o app mostra
   "Aguardando liberação" com a lista de instituições.
2. Ela toca em **Pedir acesso a …**. O app envia somente `organizationId`; nome e e-mail
   vêm da conta verificada (metadados do cadastro), nunca do corpo da requisição.
3. Um admin da instituição abre **Solicitações** no painel (`/solicitacoes`) e aprova ou recusa.
4. A aprovação cria `profiles` e `organization_members` (papel `participant`) na mesma
   transação. A pessoa toca em **Verificar novamente** no app e entra.

## Endpoints

| Método e rota | Quem | Resposta |
| --- | --- | --- |
| `GET /me/access-requests` | Qualquer conta confirmada | `AccessRequestOptions`: instituições sem vínculo e o último pedido por instituição |
| `POST /me/access-requests` | Qualquer conta confirmada | Body `{ "organizationId": "uuid" }` (somente esse campo). Idempotente enquanto pendente |
| `GET /organizations/:id/access-requests` | Admin da organização | `{ pending, recent }` (decisões dos últimos 30 dias, até 50) |
| `POST /organizations/:id/access-requests/:requestId/approve` | Admin da organização | `{ id, status: "approved", decidedAt }` |
| `POST /organizations/:id/access-requests/:requestId/reject` | Admin da organização | `{ id, status: "rejected", decidedAt }` |

Erros: `400` dados inválidos · `401` sem token · `403` sem papel admin ou conta não confirmada ·
`404` organização/pedido inexistente · `409` já é membro ou pedido já analisado ·
`429` novo pedido menos de 1 hora após uma recusa · `503` banco indisponível. Mensagens SQL nunca são expostas.

## Regras no banco

Migração `20261202120000_aex_access_requests.sql`: tabela `access_requests` com RLS e sem
grants; funções `aex_access_request_options`, `aex_request_access`, `aex_list_access_requests`
e `aex_decide_access_request`, executáveis apenas por `service_role`.

- Um único pedido pendente por pessoa e instituição (índice parcial único).
- Só admin da **mesma** organização lista ou decide; a organização vem da rota já validada pelo guard.
- Aprovar nunca promove nem rebaixa um vínculo existente e nunca concede papel admin.
- Decisões são definitivas: aprovar/recusar de novo responde `409`.

Limite conhecido: a lista de instituições é visível a qualquer conta confirmada (somente nome e id).

## Testes

```sh
npm run test:access-requests --workspace=@aex/api      # 13 HTTP + 8 SQL (PGlite)
npm run test:access-requests --workspace=@aex/admin    # cliente do painel
npm run test:access-requests --workspace=@aex/mobile   # cliente do app
```

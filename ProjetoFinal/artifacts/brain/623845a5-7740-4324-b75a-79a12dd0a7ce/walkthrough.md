# Security & Architecture Summary

**Reviewed Files**: 44
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Demo Password Bypass | `src/server/authService.ts` | 948 | O fluxo anterior aceitava login com senha padrão compartilhada e atalho de demonstração sem bloquear em produção. | High | Fixed | Removida a validação paralela por senha fixa; atalhos de demonstração agora retornam `403` fora do modo preview não-produtivo (`isDemoModeEnabled() && !isProductionEnvironment()`). |
| Simulated Password Hashes in SQL Seed | `database/schema.sql` | 1 | O script SQL inicial inseria hashes simulados com perfis privilegiados (`ADMINISTRADOR`, `PROFESSOR`). | High | Fixed | Removidas as inserções fixas; adicionado bootstrap seguro para o primeiro administrador via interface inicial ou variáveis de ambiente (`INITIAL_ADMIN_*`). |
| Weak Session Token Storage | `src/services/store.ts` | 1 | O token JWT era persistido em `localStorage`, expondo a sessão caso houvesse leitura via script no navegador. | High | Fixed | Sessão migrada para cookie `HttpOnly` (`SameSite=None; Secure; Partitioned` em HTTPS e `SameSite=Lax` em localhost HTTP) com fallback apenas em memória no cliente. |
| Permissive Cross-Origin Access | `src/server/http.ts` | 70 | Respostas de API permitiam origens genéricas sem validação estrita combinada com credenciais. | Medium | Fixed | Implementada lista de origens permitidas (`getAllowedOrigins`) validando `Origin` explicitamente e bloqueando origens externas. |
| Missing CSRF Origin Check | `src/server/http.ts` | 90 | Mutações autenticadas por cookie podiam ser disparadas sem verificação da origem da requisição. | Medium | Fixed | Adicionada verificação `verifyMutationOrigin` exigindo `Origin`/`Referer` autorizado ou cabeçalho `X-Requested-With` em `POST`/`PATCH`/`DELETE` via cookie. |
| Silent In-Memory Fallback in Production | `src/lib/db.ts` | 595 | Sem `DATABASE_URL`, a aplicação podia responder com dados em memória mesmo quando `NODE_ENV=production`. | High | Fixed | Adicionado `assertStorageAvailable()` para falhar de forma segura com `503 DATABASE_NOT_CONFIGURED` em produção quando o PostgreSQL não estiver configurado. |
| Unvalidated Image & Avatar URLs | `src/server/http.ts` | 109 | Campos `banner_url` e `foto_perfil` podiam aceitar esquemas não seguros como `javascript:` ou SVG com scripts. | Medium | Fixed | Implementado `sanitizeImageUrlOrDataUri()` aceitando apenas URLs `http:`/`https:` válidas ou `data:image/(png|jpeg|jpg|webp|gif);base64,...` até 1,5 MB. |
| Self-Privilege Escalation & Role Trust | `src/server/authService.ts` | 51 | Era necessário garantir no servidor que nenhum cadastro público pudesse definir perfil `ADMINISTRADOR` nem aprovar participante como pendente. | High | Fixed | Registro público restringido a `PARTICIPANTE` (ativo, sem fila admin) e `PROFESSOR` (pendente de aprovação admin); criação do 1º `ADMINISTRADOR` bloqueada após existir administrador. |
| Participant Verification Without External SMTP | `src/server/authService.ts` | 520 | A dependência de envio externo de e-mail travava a verificação de participantes sem provedor SMTP/Resend configurado. | Medium | Fixed | Implementada verificação de e-mail simulada exclusiva para `PARTICIPANTE`: não marca verificado ao abrir a tela, exige ação explícita do usuário com token/código de 6 dígitos validado pelo backend e persiste `email_verificado = TRUE`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Environment Secrets | `src/server/session.ts` | `AUTH_SECRET`/`JWT_SECRET` e credenciais de banco/e-mail são lidos apenas no servidor via `process.env` e bloqueados do Git pelo `.gitignore`. |
| Password Hashing & Tokens | `src/server/session.ts` | Senhas usam `bcryptjs` e tokens de verificação/recuperação são gerados com `crypto.randomBytes(32)` e gravados apenas como hash SHA-256 no banco. |
| Role & Ownership Enforcement | `src/server/eventsService.ts` | Edição de eventos, registro de frequência, emissão e moderação de certificados validam perfil e autoria no servidor antes de alterar dados. |
| Rate Limiting & Honeypot | `src/server/rateLimit.ts` | Rotas sensíveis de login, cadastro, reenvio de código e recuperação de senha possuem limite por janela de tempo e campo honeypot anti-bot. |

---

## PoC Verification

### 1. Rejeição de Login de Demonstração e Fallback em Produção Sem Banco
#### Summary
| Field | Value |
|---|---|
| Issue Type | Demo Bypass & Silent In-Memory Fallback in Production |
| Impact | High |
| Affected File | `src/lib/db.ts:595`, `src/server/authService.ts:948` |
| Test Scenario | Requisição `POST /api/auth/login` executada sob `NODE_ENV=production` sem `DATABASE_URL`. |

#### How It Was Fixed
Quando `NODE_ENV=production` ou `VERCEL_ENV=production`, `isDemoModeEnabled()` retorna `false` e `ensurePostgresSchema()` chama `assertStorageAvailable()`, interrompendo a execução com erro `503` caso não haja PostgreSQL configurado.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/health` em produção sem `DATABASE_URL` | Retorna `database: "not_configured"` |
| 2 | `POST /api/auth/login` entra em `loginUser()` -> `ensurePostgresSchema()` | Chama `assertStorageAvailable()` em `src/lib/db.ts:595` |
| 3 | Sem `DATABASE_URL` em produção, lança `503` | **Handled Safely (Status 503)** |

#### Conclusion
**Fix Verified** - Em produção sem PostgreSQL configurado, nenhum atalho de demonstração ou base em memória responde às requisições de autenticação.

---

### 2. Bloqueio de Origem Cruzada Não Autorizada e Proteção CSRF em Cookie
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Access & Cookie-Based CSRF |
| Impact | Medium |
| Affected File | `src/server/http.ts:70`, `src/server/http.ts:90` |
| Test Scenario | `GET /api/health` com `Origin: https://evil.example` e `POST /api/events` usando cookie sem `Origin`/`Referer`/`X-Requested-With`. |

#### How It Was Fixed
O middleware aplica `Access-Control-Allow-Origin` somente quando a origem consta na lista confiável (`getAllowedOrigins`) e `requireAuthenticatedUser()` exige `verifyMutationOrigin()` positivo para qualquer mutação autenticada via cookie.

#### Conclusion
**Fix Verified** - Origens externas não recebem cabeçalhos CORS permissivos e requisições mutáveis com cookie sem origem confiável são bloqueadas com HTTP `403`.

---

### 3. Verificação Simulada de Participantes e Aprovação Exclusiva de Professores
#### Summary
| Field | Value |
|---|---|
| Issue Type | Role Workflow Isolation & Backend-Validated Simulated Verification |
| Impact | High |
| Affected File | `src/server/authService.ts`, `src/server/apiApp.ts` |
| Test Scenario | Cadastro de `PROFESSOR` (bloqueado até aprovação admin), cadastro de `PARTICIPANTE` (ausente da fila admin, bloqueado até concluir verificação simulada via `POST /api/auth/verify-email` e persistente após recarregamento/relogin). |

#### How It Was Fixed
- `PROFESSOR` inicia com `status_conta = 'PENDENTE'` e só acessa rotas autenticadas após aprovação de um `ADMINISTRADOR`.
- `PARTICIPANTE` inicia com `status_conta = 'ATIVO'` e `email_verificado = FALSE`, recebe token/código simulado gerado no backend sem chamar provedor externo, tem token antigo invalidado ao reenviar, só é verificado após confirmação via `POST /api/auth/verify-email` e mantém `email_verificado = TRUE` nas requisições subsequentes (`/api/auth/me` e novo login).

#### Conclusion
**Fix Verified** - Testado em execução local com `createServerlessApiApp()`: professor pendente recebe `403 PROFESSOR_PENDING`, professor aprovado cria evento (`201`), participante antes da verificação simulada recebe `403 EMAIL_NOT_VERIFIED` e após verificação simulada (`200`) mantém sessão persistente e realiza inscrição (`200 CONFIRMADA`).

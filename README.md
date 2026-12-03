# Equilibra

> IA para estética integrativa: anamnese inteligente, plano integrativo aprovado pela profissional e acompanhamento entre sessões.

**Protótipo:** https://equilibra-site-d9tcih-5d1312-77-216-160-74.sslip.io/ (Dokploy, servidor próprio)

## Documentação
| Documento | Conteúdo |
|---|---|
| [01 — Plano de ação](docs/01-plano-de-acao.md) | Problema, solução, modelo de negócio, regulatório (LGPD), roadmap de 12 semanas, métricas e riscos |
| [02 — Arquitetura](docs/02-arquitetura.md) | C4, monorepo, modelo de dados, API, fluxos, pipeline de IA, segurança/LGPD, infra, observabilidade, ADRs |
| [03 — Backlog](docs/03-backlog.md) | 165 tasks em 14 épicos, estimativas, dependências, sprints e Definition of Done |

## Protótipo (telas modelo)
HTML e CSS estáticos em [`site/`](site/), sem build.
- **Paciente (mobile):** onboarding e consentimento LGPD, anamnese com IA, análise de pele, plano integrativo, evolução.
- **Profissional (desktop):** painel, agenda, ficha da paciente, revisão do plano da IA, assistente WhatsApp.

Rodar localmente: abra `site/index.html` no navegador.

## CI/CD
O workflow [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) funciona assim:
- **Pull requests:** roda `scripts/check-site.mjs`, que confere a estrutura HTML, o `lang`, o CSS e os links internos.
- **Push em `main`:** depois da validação, dispara o deploy no Dokploy (webhook do app `equilibra-site`, segredo `DOKPLOY_WEBHOOK`). O Dokploy puxa o repositório e serve `site/` como site estático com HTTPS.

## Stack planejada (produto)
- **Apps:** Turborepo, Next.js 15, Express 5, BullMQ/Redis.
- **Dados e auth:** PostgreSQL com Drizzle, RLS e pgvector; Better Auth.
- **IA:** Claude API e FastAPI (visão).
- **Integrações:** WhatsApp Cloud API e Asaas.
- **Infra:** Dokploy.

Detalhes em [docs/02-arquitetura.md](docs/02-arquitetura.md).

> ⚠️ As sugestões da IA apoiam a avaliação profissional e não constituem diagnóstico. Todos os dados das telas são fictícios.

# Equilibra — Arquitetura

> Versão 0.1 · 03/12/2026 · Arquitetura proposta para implementação e piloto.
> Base: [plano de ação](01-plano-de-acao.md) e as 10 [telas do protótipo](../site/index.html). As telas usam dados fictícios; não comprovam integrações ou modelos implementados.

## 1. Visão geral e princípios

Equilibra é um SaaS B2B2C para clínicas de estética integrativa. A profissional usa um painel web; a paciente usa uma PWA e, mediante autorização, recebe acompanhamento pelo WhatsApp. A IA organiza informações e sugere cuidados dentro do escopo profissional. A responsabilidade pela avaliação e aprovação permanece humana.

### 1.1. Stack e responsabilidades

| Componente | Tecnologia definida | Responsabilidade |
| --- | --- | --- |
| Monorepo | Turborepo + pnpm | Dependências, tarefas, cache de build e contratos compartilhados |
| `apps/web` | Next.js 15 App Router, React 19, TypeScript, Tailwind 4 | Painel da profissional e PWA da paciente |
| `apps/api` | Express 5 + TypeScript | API REST `/v1`, Better Auth, autorização, OpenAPI derivada de zod e webhooks |
| `apps/worker` | BullMQ + TypeScript | IA, WhatsApp, lembretes, processamento de imagem e tarefas de privacidade |
| `services/vision` | Python 3.12 + FastAPI | Qualidade, pré-processamento e estimativas visuais de pele; execução local de embeddings |
| `packages/db` | Drizzle ORM + PostgreSQL 16 + pgvector | Schema, migrações, RLS, transações, auditoria e busca de protocolos |
| `packages/ui` | React 19 + Tailwind 4 | Componentes acessíveis das duas jornadas |
| `packages/shared` | TypeScript + zod | DTOs, contratos de jobs, enums, schemas de IA e permissões |
| Autenticação | Better Auth | E-mail/senha para equipe; magic link para paciente |
| IA textual | Claude API | `claude-sonnet-5-5`: conversa, resumo e plano; `claude-haiku-5-5`: classificação e triagem |
| Filas e cache | Redis + BullMQ | Execução assíncrona, limites, locks e cache com escopo de clínica |
| Fotos | Cloudflare R2, API S3 compatível | Objetos privados criptografados e URLs assinadas de curta duração |
| Comunicação e cobrança | WhatsApp Cloud API da Meta; Asaas | Templates aprovados; Pix, boleto, cartão e assinatura recorrente |
| Operação | Docker, VPS + Dokploy, Cloudflare, GitHub Actions | Staging/produção, DNS/WAF, deploy e backups criptografados |
| Telemetria | OpenTelemetry, Sentry e pino | Traces, métricas, erros e logs estruturados sem conteúdo de saúde |

**Princípios:**

1. **Monólito modular na API.** Módulos por domínio, contratos explícitos e uma base transacional; processos separados apenas para web, API, worker e visão.
2. **Isolamento por clínica.** Dados de negócio sempre associados a `clinic_id`; RBAC, autorização por recurso e RLS se complementam.
3. **IA sem autonomia clínica.** Sem diagnóstico, medicamento ou publicação automática de plano. Resultado inválido ou incerto gera pendência humana.
4. **Privacidade desde a coleta.** Consentimento versionado por finalidade, minimização, criptografia e acesso auditado, inclusive em leituras e downloads.
5. **PostgreSQL como fonte de verdade.** Redis acelera e agenda; indisponibilidade ou perda de Redis não deve perder uma aprovação ou evento recebido.
6. **Assincronia durável.** Outbox transacional, consumidores idempotentes e retentativas limitadas. Nenhuma transação SQL permanece aberta durante chamadas externas.
7. **Evolução verificável.** Prompts, modelos, protocolos, schemas e planos têm versão. Publicação exige testes, avaliação de segurança e rastreabilidade.
8. **MVP por fases.** O plano de ação mantém foto/evolução no MVP; estimativas automáticas de pele, WhatsApp e cobrança entram na fase de escala, sob feature flags por clínica.

### 1.2. Correspondência com as telas

| Tela | Domínios e comportamento de produção |
| --- | --- |
| `paciente-onboarding` | Convite vinculado à clínica, autenticação e consentimentos de saúde, foto e WhatsApp separados; alternativa presencial |
| `paciente-anamnese` | Conversa persistida, retomada, respostas opcionais e opção explícita de não responder |
| `paciente-analise-pele` | Captura frontal e laterais, qualidade de imagem, opção de seguir sem foto e resultado com limitações |
| `paciente-plano` | Somente versão publicada após aprovação; profissional responsável, data e reavaliação |
| `paciente-evolucao` | Sessões, comparação privada, fotos padronizadas e check-ins vinculados a hábitos do plano |
| `pro-painel` | Agenda, pacientes ativas, retorno em 30 dias, recebimentos da clínica e pendências de revisão |
| `pro-agenda` | Agenda semanal por profissional, estados do atendimento, conflitos de horário e fuso da clínica |
| `pro-paciente` | Anamnese e resumo pendente/validado, histórico, fotos autorizadas e estimativas revisadas |
| `pro-plano-ia` | Aprovar, editar ou remover cada item; checklist, controle de versão e aprovação final |
| `pro-whatsapp` | Templates, janelas de envio, lembretes em 24 h, check-in após 3 dias, reengajamento após 45 dias e transferência humana |

Recebimentos dos atendimentos da clínica e MRR da Equilibra são métricas distintas. O Asaas cobra a **assinatura SaaS da clínica**. No MVP, o valor recebido de um atendimento pode ser registrado manualmente na sessão; cobranças da clínica às pacientes e contabilidade completa ficam fora desse módulo.

## 2. C4: contexto e containers

Os diagramas usam `flowchart` estável do Mermaid, com níveis, fronteiras e relações do C4 identificados por rótulos. Assim, dispensam a sintaxe experimental de C4 e renderizam no GitHub. “Container” representa uma unidade executável ou armazenamento, não necessariamente um único container Docker.

### 2.1. Nível 1 — Contexto

```mermaid
flowchart LR
    Pac["Pessoa: paciente"]
    Pro["Pessoa: profissional"]
    Equipe["Pessoa: owner e recepção"]
    DPO["Pessoa: encarregado e operação autorizada"]
    EQ["Sistema: Equilibra<br/>Avaliação assistida e acompanhamento integrativo"]
    Claude["Sistema externo: Claude API"]
    Meta["Sistema externo: WhatsApp Cloud API"]
    Asaas["Sistema externo: Asaas"]
    Email["Sistema externo: entrega de e-mail transacional"]
    Pac -->|"PWA: consentimento, conversa, plano e evolução"| EQ
    Pro -->|"Painel: avaliação, revisão e aprovação"| EQ
    Equipe -->|"Gestão e agenda conforme permissões"| EQ
    DPO -->|"Solicitações, incidentes e auditoria"| EQ
    EQ -->|"Contexto mínimo e saída estruturada"| Claude
    EQ <-->|"Templates, respostas e status"| Meta
    Meta <-->|"Mensagens consentidas"| Pac
    EQ <-->|"Assinaturas e eventos de pagamento"| Asaas
    EQ -->|"Magic link e recuperação de acesso"| Email
    Email -->|"Link temporário"| Pac
```

O serviço de entrega de e-mail é uma dependência operacional do magic link; contratar SMTP ou API transacional antes do piloto, sem definir outro sistema de autenticação. Sentry, Cloudflare e R2 aparecem no nível de containers por serem infraestrutura.

### 2.2. Nível 2 — Containers

```mermaid
flowchart TB
    Browser["Paciente e equipe<br/>Navegador / PWA"]
    Edge["Cloudflare<br/>DNS, WAF e TLS"]
    subgraph EQ["Sistema Equilibra — rede privada na VPS / Dokploy"]
        Proxy["Proxy de entrada do Dokploy"]
        Web["apps/web<br/>Next.js 15, React 19, Tailwind 4"]
        API["apps/api<br/>Express 5, Better Auth, REST /v1"]
        Worker["apps/worker<br/>Consumidores e agendadores BullMQ"]
        Vision["services/vision<br/>Python 3.12, FastAPI"]
        PG[("PostgreSQL 16 + pgvector<br/>Dados, RLS, outbox e auditoria")]
        Redis[("Redis<br/>Filas BullMQ e cache segregado")]
        OTel["OpenTelemetry Collector<br/>Recepção e exportação de telemetria"]
    end
    R2[("Cloudflare R2<br/>Fotos privadas e backups segregados")]
    Claude["Claude API<br/>Sonnet 5.5 / Haiku 5.5"]
    Meta["Meta Cloud API"]
    Asaas["Asaas"]
    Email["E-mail transacional"]
    Sentry["Sentry e destino de métricas/traces"]
    Browser -->|HTTPS| Edge --> Proxy
    Proxy -->|"Páginas e assets"| Web
    Proxy -->|"/v1 e webhooks"| API
    Web -->|"REST autenticado, inclusive SSR"| API
    Browser -->|"REST via mesma origem"| Edge
    API -->|"Drizzle, transações com RLS"| PG
    API -->|"Sessão, limites e cache"| Redis
    Worker <-->|"Jobs e locks"| Redis
    Worker <-->|"Outbox, estados e RLS"| PG
    Worker -->|"IA textual"| Claude
    Worker -->|"HTTP privado autenticado"| Vision
    Vision -->|"Leitura temporária autorizada"| R2
    API -->|"Assinatura de acesso e metadados"| R2
    Browser -->|"Upload/download com URL temporária"| R2
    Worker -->|"Objetos derivados e exclusões"| R2
    Worker -->|"Envio"| Meta
    Meta -->|"Webhook assinado"| Edge
    API -->|"Criar/consultar assinatura"| Asaas
    Asaas -->|"Webhook autenticado"| Edge
    Worker -->|"Entrega de e-mail"| Email
    API --> OTel
    Web --> OTel
    Worker --> OTel
    Vision --> OTel
    OTel --> Sentry
```

Frontend sem conexão com o banco ou credenciais de terceiros. A API centraliza regras; o worker reutiliza os serviços de domínio necessários sem contornar RLS. Visão não acessa PostgreSQL: recebe tarefa mínima, devolve resultado tipado e não preserva arquivos temporários. Apenas web/API têm entrada pública; Redis, PostgreSQL e FastAPI permanecem privados.

## 3. Estrutura do monorepo

Estrutura **alvo**, a ser criada na implementação. Este documento não altera o protótipo nem cria o scaffold.

```text
equilibra/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   ├── (profissional)/       # Painel, agenda, ficha, planos e WhatsApp
│   │   │   └── (paciente)/           # Onboarding, anamnese, pele, plano e evolução
│   │   ├── features/                 # UI e clientes REST por domínio
│   │   ├── public/                   # Manifesto, ícones e shell PWA
│   │   └── Dockerfile
│   ├── api/
│   │   ├── src/
│   │   │   ├── auth/                 # Better Auth e entrega de links
│   │   │   ├── modules/              # Clínicas, pacientes, consentimentos, anamnese,
│   │   │   │                        # fotos, planos, protocolos, agenda, evolução,
│   │   │   │                        # WhatsApp, cobrança, privacidade e auditoria
│   │   │   ├── middleware/           # Sessão, tenant, RBAC, limites e trace
│   │   │   ├── integrations/         # R2, Meta, Asaas e contratos internos
│   │   │   ├── openapi/              # Geração a partir de zod
│   │   │   └── server.ts
│   │   └── Dockerfile
│   └── worker/
│       ├── src/
│       │   ├── jobs/                 # IA, imagem, lembrete, check-in, exportar/excluir
│       │   ├── ai/                   # Prompts versionados, tools, RAG e guardrails
│       │   ├── dispatchers/          # Outbox e reconciliação
│       │   └── schedulers/           # Regras por clínica e fuso
│       └── Dockerfile
├── services/
│   └── vision/
│       ├── app/                      # FastAPI, qualidade, pele e embeddings locais
│       ├── tests/
│       ├── models/                   # Manifestos de modelos e hashes; pesos fora do Git
│       ├── pyproject.toml            # Dependências Python com lock próprio
│       └── Dockerfile
├── packages/
│   ├── db/
│   │   ├── src/schema/               # Domínio, auth e tabelas operacionais
│   │   ├── src/repositories/         # Queries que exigem contexto transacional
│   │   ├── migrations/              # SQL revisado, RLS, índices e extensões
│   │   └── drizzle.config.ts
│   ├── ui/src/                      # Componentes compartilhados
│   └── shared/src/                  # zod, DTOs, schemas de jobs e política de papéis
├── tests/                           # Integração, isolamento de tenants e Playwright
├── infra/                           # Compose, Dokploy, backup e telemetria
├── .github/workflows/               # CI, imagens, deploy e GitHub Pages
├── docs/                            # Plano e arquitetura
├── site/                            # Protótipo estático existente; somente dados fictícios
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── package.json
└── turbo.json
```

`shared` não importa banco ou UI; `ui` não importa API; web consome contratos, não repositories. API e worker importam `db` e `shared`. O contrato HTTP de visão é validado em Pydantic e no retorno por zod; fixtures de contrato detectam divergências entre Python e TypeScript. Turborepo orquestra também as verificações Python por comandos do serviço; pnpm não gerencia suas dependências.

## 4. Modelo de dados

### 4.1. Convenções

- IDs de domínio em UUID; configurar Better Auth para o mesmo formato em `users` e tabelas técnicas. Datas de evento em `timestamptz` UTC; `clinics.timezone` guarda um identificador IANA, inicialmente `America/Fortaleza`. Datas de check-in são locais à clínica.
- Tabelas de negócio possuem `clinic_id NOT NULL`, `created_at` e `updated_at`, salvo registros imutáveis, que só precisam de criação. O ER omite timestamps repetidos para legibilidade.
- `users` representa identidade global; `memberships` representa papel **por clínica**. A mesma pessoa pode participar de várias clínicas, sem compartilhar o prontuário. `patients.user_id` é opcional até aceitar o convite.
- FKs de negócio são compostas por `(clinic_id, id)` com `UNIQUE (clinic_id, id)` no destino. Relações entre recursos de uma paciente também validam `patient_id`; não basta pertencerem à mesma clínica.
- Campos `*_enc` são conteúdo sensível criptografado na aplicação com chave versionada. JSONB guarda estrutura e metadados não sensíveis; conteúdo de saúde serializado fica cifrado. Consentimentos guardam finalidade, versão e hash do texto exibido.
- `sessions` significa **atendimento realizado**, não sessão de autenticação. `protocols` contém versões de unidades curadas recuperáveis, incluindo `embedding` pgvector.

### 4.2. Entidades e relações

```mermaid
erDiagram
    clinics ||--o{ memberships : possui
    users ||--o{ memberships : participa
    clinics ||--o{ patients : acompanha
    users o|--o{ patients : acessa
    memberships o|--o{ patients : responsavel
    patients ||--o{ consents : registra
    patients ||--o{ anamneses : responde
    anamneses ||--o{ anamnesis_messages : contem
    patients ||--o{ photos : autoriza
    photos ||--o{ skin_analyses : origina
    patients ||--o{ care_plans : recebe
    anamneses o|--o{ care_plans : fundamenta
    skin_analyses o|--o{ care_plans : apoia
    memberships o|--o{ care_plans : aprova
    care_plans ||--o{ care_plan_items : contem
    clinics ||--o{ protocols : disponibiliza
    protocols o|--o{ care_plan_items : referencia
    patients ||--o{ appointments : agenda
    memberships ||--o{ appointments : atende
    appointments o|--o| sessions : resulta
    patients ||--o{ sessions : realiza
    memberships ||--o{ sessions : registra
    care_plans o|--o{ sessions : orienta
    care_plan_items ||--o{ habit_checkins : acompanha
    patients ||--o{ habit_checkins : informa
    patients ||--o{ whatsapp_conversations : conversa
    whatsapp_conversations ||--o{ whatsapp_messages : contem
    clinics ||--o{ subscriptions : contrata
    clinics ||--o{ audit_logs : registra
    users o|--o{ audit_logs : executa

    clinics {
        uuid id PK
        string name
        string timezone
        string status
        jsonb automation_settings
        string whatsapp_phone_number_id UK
        string encryption_key_ref
    }
    users {
        uuid id PK
        string email UK
        boolean email_verified
        string name_enc
        string status
    }
    memberships {
        uuid id PK
        uuid clinic_id FK
        uuid user_id FK
        string role
        string status
        string professional_council
        string registration_enc
        jsonb allowed_scope
    }
    patients {
        uuid id PK
        uuid clinic_id FK
        uuid user_id FK
        uuid responsible_membership_id FK
        string record_number
        string profile_enc
        string contact_lookup_hash
        string status
    }
    consents {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        string purpose
        string policy_version
        string policy_hash
        string decision
        datetime recorded_at
        uuid supersedes_id FK
        string evidence_enc
    }
    anamneses {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        string status
        int revision
        string answers_enc
        string summary_enc
        uuid validated_by_membership_id FK
        string prompt_version
        string model_id
        datetime completed_at
    }
    anamnesis_messages {
        uuid id PK
        uuid clinic_id FK
        uuid anamnesis_id FK
        int sequence
        string client_message_id
        string role
        string content_enc
        string domain
        boolean skipped
        string run_id
    }
    skin_analyses {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid photo_id FK
        string status
        string scores_enc
        string quality_enc
        string uncertainty_enc
        string model_version
        uuid reviewed_by_membership_id FK
    }
    photos {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid consent_id FK
        uuid session_id FK
        string object_key UK
        string derived_object_key
        string angle
        string status
        string checksum
        datetime captured_at
        datetime retention_until
    }
    care_plans {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid anamnesis_id FK
        uuid skin_analysis_id FK
        uuid supersedes_id FK
        int version
        int revision
        string status
        string provenance_enc
        string patient_notes_enc
        uuid approved_by_membership_id FK
        jsonb approval_checklist
        string approved_content_hash
        datetime approved_at
        datetime published_at
        datetime reassessment_at
    }
    care_plan_items {
        uuid id PK
        uuid clinic_id FK
        uuid care_plan_id FK
        uuid protocol_id FK
        int position
        string category
        string content_enc
        string rationale_enc
        jsonb schedule
        string review_status
        uuid reviewed_by_membership_id FK
        datetime reviewed_at
    }
    protocols {
        uuid id PK
        uuid clinic_id FK
        string protocol_key
        int version
        string title
        string content
        jsonb council_scope
        jsonb contraindications
        jsonb source_references
        string status
        uuid approved_by_membership_id FK
        vector embedding
        string embedding_model
        int embedding_dimensions
    }
    appointments {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid professional_membership_id FK
        datetime starts_at
        datetime ends_at
        string type
        string status
        int revision
    }
    sessions {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid appointment_id FK
        uuid professional_membership_id FK
        uuid care_plan_id FK
        datetime occurred_at
        string notes_enc
        string status
        int amount_received_cents
        datetime received_at
    }
    habit_checkins {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid care_plan_item_id FK
        date local_date
        string status
        string note_enc
        string source
        string source_event_id
    }
    whatsapp_conversations {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        string phone_number_id
        string contact_enc
        string status
        datetime last_inbound_at
        datetime service_window_until
        datetime opted_out_at
        uuid assigned_membership_id FK
    }
    whatsapp_messages {
        uuid id PK
        uuid clinic_id FK
        uuid conversation_id FK
        string provider_message_id
        string deduplication_key UK
        string direction
        string type
        string template_name
        string template_version
        string content_enc
        string status
        datetime delivered_at
    }
    subscriptions {
        uuid id PK
        uuid clinic_id FK
        string asaas_customer_id
        string asaas_subscription_id UK
        string plan_code
        string status
        int amount_cents
        string payment_method
        datetime current_period_end
        datetime provider_updated_at
    }
    audit_logs {
        uuid id PK
        uuid clinic_id FK
        uuid actor_user_id FK
        string service_actor
        string action
        string resource_type
        uuid resource_id
        string outcome
        string request_id
        string trace_id
        jsonb safe_metadata
        datetime occurred_at
    }
```

`clinic_id` de cada tabela aponta a `clinics`; essas arestas repetidas e algumas referências de revisor/autor foram omitidas. Atributos FK opcionais admitem nulo: paciente ainda sem login, sessão avulsa sem agendamento, foto sem sessão e plano sem análise de pele, por exemplo.

### 4.3. Integridade, estados e índices

| Recurso | Regras e índices |
| --- | --- |
| Vínculos e paciente | `UNIQUE (clinic_id, user_id, role)` em memberships; uma pessoa pode acumular papéis. `UNIQUE (clinic_id, user_id)` parcial em patients, quando vinculado; prontuário único por clínica. Profissional responsável deve ter vínculo ativo e escopo verificado |
| Consentimento | Eventos imutáveis `granted`, `denied`, `revoked`, encadeados por finalidade. Lock por paciente/finalidade evita decisões concorrentes; consentimento efetivo é a última decisão válida para a versão exigida |
| Anamnese | `in_progress → awaiting_summary → awaiting_review → completed`, além de `failed`/`cancelled`. Unique por anamnese/sequência e por anamnese/`client_message_id`; distinguir resposta omitida de negativa |
| Fotos/análise | Foto: `pending_upload → quarantined → ready`, ou `rejected`/`deleted`. Análise: `queued → processing → awaiting_review → reviewed`, ou `insufficient_quality`/`failed`/`cancelled`. Índices por paciente/data e status; nenhum escore fabricado quando o modelo não pode estimar |
| Plano | `generating → draft → in_review → approved → published → superseded`; também `rejected`/`failed`. Unique paciente/versão; no máximo um publicado atual por paciente. Nova versão substitui a anterior atomicamente |
| Itens | `pending`, `approved`, `removed`; editar conteúdo invalida a aprovação do item e do plano. Item removido não é exibido à paciente. Conteúdo publicado é imutável; alterações criam outra versão |
| Protocolos | Unique clínica/`protocol_key`/versão; apenas versões curadas, ativas e aprovadas entram no RAG. B-tree de clínica/status/escopo; índice vetorial conforme volume e benchmark, mantendo filtro de tenant |
| Agenda | `ends_at > starts_at`; índice clínica/profissional/início e constraint de exclusão de intervalos sobrepostos por profissional para estados ativos, usando GiST e `btree_gist` |
| Sessão/check-in | Agendamento não nulo único em sessions. Valores monetários inteiros, não negativos. Check-in único por clínica/paciente/item/data local; só item de hábito de plano publicado acessível à paciente |
| WhatsApp | Unique por clínica/número da Meta/paciente na conversa; `provider_message_id` não nulo único no escopo do número; eventos de entrega fora de ordem não regridem estado. Respostas de saúde só acessíveis à equipe clínica autorizada |
| Assinatura/auditoria | Histórico de assinaturas, no máximo uma vigente por clínica; auditoria por clínica/data e recurso/data, somente append para a aplicação |

### 4.4. Tabelas técnicas necessárias

As 19 entidades acima são o núcleo de negócio. A implementação também precisa destas tabelas técnicas, no mesmo PostgreSQL:

- `auth_sessions`, `auth_accounts` e `auth_verifications`, mapeadas no adapter Drizzle do Better Auth. `users` mapeia a entidade de usuário; hashes de senha ficam em `auth_accounts`, não em `sessions` de atendimento. Migrações são revisadas e executadas no deploy, sem DDL automático na inicialização. [Schema do Better Auth](https://better-auth.com/docs/concepts/database).
- `outbox_events`: evento, clínica, recurso, tipo, chave idempotente, disponibilidade e estado de entrega. Gravada na mesma transação da alteração de domínio; dispatcher publica no BullMQ. Duplicatas são esperadas.
- `webhook_events`: provedor, identificador externo único, integração/clínica resolvida no servidor, payload mínimo cifrado, data e estado. Recepção durável antes de responder; processamento via outbox.
- `ai_runs`: execução, clínica/paciente, tarefa, versões, hashes de entrada, IDs das fontes, modelo, tokens, custo, tempos, validação e motivo de bloqueio; sem cópia de conversa em texto aberto.
- `privacy_requests`: titular, clínica, tipo, identidade verificada, escopo, estado, prazos e comprovantes de atendimento. Exportação usa objeto temporário e download autenticado.

Essas tabelas não ampliam a stack. Credenciais de autenticação e integração usam privilégios próprios; tabelas técnicas com dados de clínica também têm RLS. Filas transportam IDs e referências, evitando duplicar dados de saúde em Redis.

## 5. API REST por módulo

### 5.1. Convenções de contrato

- Base `/v1`; JSON e schemas zod compartilhados para entrada, saída, parâmetros e erros. A OpenAPI é gerada desses contratos e publicada em `/v1/openapi.json`; documentação interativa apenas para equipe autorizada.
- Sessão Better Auth em cookie `HttpOnly`, `Secure`, `SameSite`, preferencialmente com web/API na mesma origem e proxy por caminho. SSR encaminha apenas os cookies necessários à API.
- A clínica selecionada é uma indicação do cliente, nunca uma autorização. A API valida vínculo ativo e paciente correspondente antes de estabelecer o contexto transacional; não aceita `clinic_id` arbitrário no corpo como fonte de verdade.
- Listagens paginadas por cursor, limite máximo e filtros permitidos. Recursos não autorizados retornam resposta que não revela sua existência; operações explicitamente proibidas retornam `403`.
- `201` para criação síncrona; `202` com `operation_id` e `Location` para jobs; `409` para estado/conflito; `412` para revisão divergente em `If-Match`; `422` para contrato inválido; `429` para limite de uso. Erro padronizado com código, mensagem segura e `request_id`.
- `Idempotency-Key` em criação de mensagens, análises, planos, exportações e operações de cobrança. Escopo: clínica, ator, rota e hash do corpo; reutilizar a mesma chave com outro corpo é conflito. Persistência durável, não apenas TTL Redis.
- SSE opcional em `GET /v1/operations/{id}/events`, ou polling de `GET /v1/operations/{id}`. Ambos autenticados, autorizados e com resultado validado; não expor tokens brutos do modelo ou raciocínio interno.

### 5.2. Rotas principais

Todos os caminhos da tabela são relativos a `/v1`. `:id` representa parâmetro de rota; a OpenAPI utiliza `{id}`. “Profissional” significa vínculo ativo, escopo compatível e acesso ao prontuário; ser owner por si só não concede essa autorização.

| Módulo | Método e caminho | Acesso e efeito |
| --- | --- | --- |
| Auth | `POST /auth/sign-in/email`, `POST /auth/sign-out`, `GET /auth/get-session` | Rotas Better Auth de entrada, saída e sessão |
| Auth | `POST /auth/sign-in/magic-link`, `GET /auth/magic-link/verify` | Link temporário, uso único, redirect permitido e paciente convidada; respostas sem enumeração de e-mail |
| Auth | `POST /auth/request-password-reset`, `POST /auth/reset-password` | Recuperação conforme contrato da versão fixada de Better Auth; limitar abuso e não registrar tokens |
| Identidade | `GET /me`, `GET /me/clinics` | Próprio usuário e clínicas com vínculo válido |
| Clínicas | `POST /clinics`, `GET /clinics/current`, `PATCH /clinics/current` | Provisionamento autorizado; owner gerencia configurações, fuso e preferências |
| Equipe | `GET /memberships`, `POST /memberships/invitations`, `PATCH /memberships/:id` | Owner convida, concede/remove papéis e registra credenciais verificadas; não remove o último owner |
| Pacientes | `GET /patients`, `POST /patients`, `GET /patients/:id`, `PATCH /patients/:id` | Equipe conforme campos permitidos; recepção vê somente dados administrativos |
| Pacientes | `POST /patients/:id/invitations` | Convite com vínculo de clínica/paciente; identidade global não dá acesso a prontuários de outra clínica |
| Consentimentos | `GET /patients/:id/consents`, `POST /patients/:id/consents` | Titular registra escolha para finalidade/versão; equipe consulta evidência conforme atribuição |
| Consentimentos | `POST /patients/:id/consents/:consentId/revocations` | Titular ou equipe após pedido verificado; novo evento e suspensão imediata da finalidade |
| Anamnese | `POST /patients/:id/anamneses`, `GET /anamneses/:id` | Paciente ou profissional; início/retomada com consentimento de saúde/IA |
| Anamnese | `GET /anamneses/:id/messages`, `POST /anamneses/:id/messages` | Histórico autorizado e próxima resposta assíncrona; campo de pergunta pulada |
| Anamnese | `POST /anamneses/:id/completion`, `POST /anamneses/:id/summary-validation` | Paciente encerra respostas; profissional valida/corrige resumo com revisão esperada |
| Fotos | `POST /patients/:id/photos/upload-url`, `POST /photos/:id/completion` | Criar intenção e confirmar objeto; foto segue em quarentena até validação |
| Fotos | `GET /patients/:id/photos`, `GET /photos/:id/download-url`, `DELETE /photos/:id` | Listar metadados, autorizar acesso curto e solicitar remoção conforme retenção |
| Pele | `POST /photos/:id/skin-analyses`, `GET /skin-analyses/:id` | Solicitar job ou consultar estado; paciente só recebe projeção permitida após revisão |
| Pele | `POST /skin-analyses/:id/reviews` | Profissional valida limitações e resultado; qualidade insuficiente solicita nova captura |
| Protocolos | `GET /protocols`, `GET /protocols/:id`, `POST /protocols/search` | Profissional; busca filtrada por clínica, versão, situação e escopo |
| Protocolos | `POST /protocols`, `PATCH /protocols/:id`, `POST /protocols/:id/approvals` | Curadoria designada entre profissionais; nova versão e reindexação, sem publicação por recepção |
| Planos | `POST /patients/:id/care-plans/generations` | Profissional solicita sugestão com fontes e revisões fixadas |
| Planos | `GET /patients/:id/care-plans`, `GET /care-plans/:id` | Profissional acessa revisão; paciente somente plano publicado e seus itens visíveis |
| Planos | `PATCH /care-plans/:id`, `PATCH /care-plans/:id/items/:itemId` | Editar rascunho/observações e aprovar, editar ou remover item; exige `If-Match` |
| Planos | `POST /care-plans/:id/approval`, `POST /care-plans/:id/rejection` | Profissional aprova/publica atomicamente, ou devolve para ajuste; registra checklist e hash |
| Planos | `POST /care-plans/:id/revisions` | Criar versão sucessora sem modificar a publicada |
| Agenda | `GET /appointments`, `POST /appointments`, `PATCH /appointments/:id` | Equipe agenda/reagenda/cancela; conflitos protegidos também no banco |
| Agenda | `POST /appointments/:id/confirmation` | Paciente vinculada ou equipe confirma; retorno WhatsApp não expõe prontuário |
| Sessões | `POST /patients/:id/sessions`, `GET /patients/:id/sessions`, `PATCH /sessions/:id` | Profissional registra atendimento e evolução; correção mantém trilha de auditoria |
| Evolução | `GET /patients/:id/timeline`, `GET /patients/:id/progress` | Projeção privada de sessões, fotos comparáveis e check-ins |
| Hábitos | `GET /patients/:id/habit-checkins`, `PUT /patients/:id/habit-checkins/:itemId/:date` | Paciente registra/atualiza hábito próprio; fonte, dia e item evitam duplicação |
| WhatsApp | `GET /whatsapp/conversations`, `GET /whatsapp/conversations/:id/messages` | Administrativo para recepção; conteúdo de saúde restrito à profissional |
| WhatsApp | `POST /whatsapp/conversations/:id/messages`, `POST /whatsapp/conversations/:id/handoff` | Envio autorizado com template ou resposta na janela; assumir/devolver atendimento |
| WhatsApp | `GET /whatsapp/templates`, `PATCH /whatsapp/automations` | Owner configura; profissional aprova texto/propósito e Meta aprova template |
| WhatsApp | `GET /webhooks/whatsapp`, `POST /webhooks/whatsapp` | Verificação da Meta e recebimento com assinatura do corpo bruto; sem cookie de usuário |
| Cobrança | `GET /billing/plans`, `GET /billing/subscription`, `POST /billing/subscription` | Owner consulta catálogo e contrata recorrência Asaas |
| Cobrança | `PATCH /billing/subscription`, `POST /billing/subscription/cancellation`, `GET /billing/payments` | Owner altera/cancela e consulta cobranças SaaS; sem armazenar número de cartão/CVV |
| Cobrança | `POST /webhooks/asaas` | Token de webhook validado; registro durável e conciliação de status |
| Painel | `GET /dashboard/metrics`, `GET /dashboard/review-queue` | Indicadores conforme papel e pendências clínicas apenas para profissional |
| Privacidade | `POST /privacy/exports`, `POST /privacy/erasures`, `GET /privacy/requests/:id` | Próprio titular ou representante validado; processamento rastreável e assíncrono |
| Privacidade | `POST /privacy/rectifications` | Correções do titular com histórico; não reescrever silenciosamente registros clínicos |
| Auditoria | `GET /audit-logs` | Owner/encarregado com atribuição específica, filtros e exportação auditada |
| Operação | `GET /operations/:id`, `GET /operations/:id/events` | Estado e eventos somente ao ator autorizado àquele recurso |
| Saúde técnica | `GET /health/live`, `GET /health/ready` | Respostas mínimas; detalhes internos protegidos, sem credenciais/configuração |

O handler Better Auth é montado antes do parser JSON; webhooks que verificam assinatura recebem corpo bruto antes de qualquer transformação. Express 5 requer wildcard nomeado no handler de autenticação. Fixar e testar os caminhos efetivos na OpenAPI e no contrato de integração. [Integração Express do Better Auth](https://www.better-auth.com/docs/integrations/express).

Meta: verificar `X-Hub-Signature-256` com o segredo do app; a clínica é resolvida pelo `phone_number_id` cadastrado. Asaas: validar `asaas-access-token` com comparação segura, resolver assinatura/cliente conhecido e reconciliar eventos fora de ordem. Em ambos, persistir inbox/outbox antes do `200`; indisponibilidade de persistência retorna erro para permitir nova entrega. O Asaas considera `200` a confirmação de sucesso. [Recepção de webhooks Asaas](https://docs.asaas.com/docs/receba-eventos-do-asaas-no-seu-endpoint-de-webhook).

## 6. Fluxos principais

Nos diagramas, “Banco” inclui tabelas de negócio, auditoria e outbox; “Fila” representa Redis/BullMQ. O dispatcher só marca a outbox após confirmação da publicação. Uma queda nesse intervalo pode duplicar o job, tratado por chave idempotente e estado no banco.

### 6.1. Anamnese conversacional com IA

```mermaid
sequenceDiagram
    autonumber
    actor Pac as Paciente
    participant Web as PWA
    participant API as API
    participant DB as Banco com RLS
    participant Q as Fila
    participant W as Worker IA
    participant LLM as Claude Sonnet 5.5
    Pac->>Web: Responder ou pular pergunta
    Web->>API: POST mensagem com chave idempotente
    API->>DB: Validar vínculo, finalidade e revisão
    API->>DB: Transação: mensagem, operação, auditoria e outbox
    API-->>Web: 202 e operation_id
    W->>DB: Dispatcher lê outbox pendente
    W->>Q: Publicar job com IDs
    Q->>W: Executar próxima resposta da anamnese
    W->>DB: Revalidar consentimento e carregar snapshot mínimo
    Note over W,DB: Finalizar leitura transacional antes de chamar IA
    W->>LLM: Prompt versionado, contexto e tools permitidas
    LLM-->>W: Tool use com resposta estruturada
    W->>W: zod, guardrails e limite de turnos/custo
    alt Resultado seguro e fonte ainda atual
        W->>DB: Persistir resposta e etapa com revisão esperada
        Web->>API: Consultar operação ou SSE
        API-->>Web: Próxima pergunta validada
    else Falha, revogação ou contexto desatualizado
        W->>DB: Marcar bloqueio/falha sem publicar resposta
        API-->>Web: Estado seguro e opção de retomar com equipe
    end
    Pac->>API: Solicitar conclusão da conversa
    API->>DB: Registrar pedido e outbox para resumo
    Q->>W: Job de resumo após despacho
    W->>LLM: Gerar resumo estruturado e lacunas
    W->>DB: Salvar resumo validado como awaiting_review
    Note over API,DB: Profissional valida resumo; ausência de relato não vira ausência de condição
```

Serializar turnos por anamnese e limitar respostas simultâneas; lock Redis é auxílio, revisão no banco é a proteção final. Preservar a resposta da paciente quando a IA falhar. Não recomeçar nem cobrar nova execução em cada polling. A paciente pode omitir ciclo hormonal e outras perguntas sensíveis, sem inferência automática.

### 6.2. Registro e análise de foto

```mermaid
sequenceDiagram
    autonumber
    actor Pac as Paciente
    participant API as API
    participant DB as Banco com RLS
    participant R2 as R2 privado
    participant Q as Fila de imagem
    participant W as Worker
    participant V as FastAPI Vision
    actor Pro as Profissional
    Pac->>API: Solicitar upload com finalidade de foto vigente
    API->>DB: Verificar autorização e criar intenção
    API-->>Pac: URL PUT curta para chave de quarentena
    Pac->>R2: Enviar imagem por HTTPS
    Pac->>API: Confirmar upload
    API->>R2: HEAD e verificação de tamanho/metadados
    API->>DB: Criar operação e outbox
    API-->>Pac: 202, processamento pendente
    W->>DB: Dispatcher lê outbox
    W->>Q: Enfileirar IDs da foto e operação
    Q->>W: Processar
    W->>DB: Revalidar finalidade e autorização
    W->>V: IDs opacos, parâmetros e leitura temporária limitada
    V->>R2: Ler objeto autorizado
    V->>V: Decodificar, limitar pixels, remover EXIF e avaliar qualidade
    alt Qualidade suficiente e modelo validado disponível
        V->>V: Estimar características e incerteza
        V-->>W: Resultado tipado e imagem sanitizada
        W->>R2: Guardar derivado privado e eliminar temporários
        W->>DB: Revalidar e salvar awaiting_review
        Pro->>API: Revisar estimativas e limitações
        API->>DB: Registrar revisão e projeção autorizada
        Pac->>API: Consultar resultado revisado
        API-->>Pac: Estimativas de apoio, sem diagnóstico
    else Foto inadequada ou modelo indisponível
        V-->>W: Motivo de recaptura ou indisponibilidade
        W->>DB: Estado insuficiente, sem escores
        API-->>Pac: Orientação de nova captura ou seguir sem análise
    end
```

Validar tipo real, dimensões, tamanho máximo inicial de 10 MB e limite de pixels no decodificador. Upload não implica objeto confiável. URLs iniciais de upload: até 5 minutos; leitura: até 60 segundos. São credenciais temporárias que podem continuar válidas até expirar: revogação bloqueia novas URLs, remove acesso/objetos quando aplicável e não promete recolher uma imagem já baixada.

Fotos frontal/laterais compartilham um identificador de captura em metadados. Comparar apenas registros compatíveis em luz, ângulo, câmera e qualidade; mostrar incerteza. Escala de presença aparente de 0 a 100, se validada, não mede saúde ou gravidade. No MVP sem modelo validado, guardar fotos e revisão humana, sem reproduzir os números fictícios do protótipo.

### 6.3. Geração, revisão e aprovação do plano

```mermaid
sequenceDiagram
    autonumber
    actor Pro as Profissional
    participant API as API
    participant DB as Banco com RLS e pgvector
    participant Q as Fila IA
    participant W as Worker IA
    participant LLM as Claude Sonnet 5.5
    actor Pac as Paciente
    Pro->>API: Gerar plano para paciente
    API->>DB: Verificar escopo, consentimento e fontes
    API->>DB: Criar versão generating e outbox
    API-->>Pro: 202 e operation_id
    W->>DB: Dispatcher lê outbox
    W->>Q: Publicar geração
    Q->>W: Executar com snapshot de fontes
    W->>DB: Recuperar protocolos curados e elegíveis da clínica
    W->>LLM: Contexto mínimo, fontes, escopo e tools
    LLM-->>W: Itens, referências, lacunas e justificativas
    W->>W: Validar estrutura, referências e guardrails
    W->>DB: Salvar draft com itens pending
    Pro->>API: Editar, aprovar ou remover cada item com If-Match
    API->>DB: Atualizar revisão e auditoria
    Pro->>API: Aprovação final com checklist e revisão esperada
    API->>DB: Transação com lock: revalidar fontes e permissões
    alt Todos os itens mantidos aprovados e conteúdo válido
        API->>DB: Registrar aprovador, hash e datas; publicar versão
        API->>DB: Substituir versão anterior e gravar outbox de aviso
        API-->>Pro: Plano publicado
        Pac->>API: Consultar meu plano
        API-->>Pac: Apenas conteúdo publicado e orientações revisadas
    else Item pendente, fonte alterada ou escopo incompatível
        API-->>Pro: Conflito ou pendência para nova revisão
    end
```

Exigir ao menos um item mantido, checklist completo e aprovação individual de todos os itens visíveis. Não permitir definir `published` via PATCH genérico ou tool. Uma anamnese corrigida, análise invalidada ou protocolo revogado torna a aprovação pendente de nova avaliação. Plano publicado só muda por versão sucessora; avisos no WhatsApp levam à PWA autenticada, sem copiar dados de saúde.

### 6.4. Lembrete e check-in pelo WhatsApp

```mermaid
sequenceDiagram
    autonumber
    participant S as Agendador do worker
    participant DB as Banco com RLS
    participant Q as Fila WhatsApp
    participant W as Worker WhatsApp
    participant Meta as Meta Cloud API
    actor Pac as Paciente
    participant API as API de webhooks
    participant H as Claude Haiku 5.5
    actor Pro as Profissional
    S->>DB: Localizar consulta em 24 h ou sessão há 3 dias
    S->>DB: Criar intenção única e outbox no fuso da clínica
    S->>Q: Despachar intenção após commit
    Q->>W: Executar lembrete ou check-in
    W->>DB: Revalidar opt-in, opt-out, horário e versão do evento
    alt Autorização e template aprovados
        W->>Meta: Enviar template mínimo e autorizado
        Meta-->>W: ID de mensagem ou erro
        W->>DB: Registrar resultado sem presumir entrega
        Meta-->>Pac: Lembrete ou convite para check-in
        Pac->>Meta: Resposta ou pedido de pausa
        Meta->>API: Webhook assinado
        API->>API: Validar assinatura e integração
        API->>DB: Persistir evento único e outbox
        API-->>Meta: 200 após persistência
        W->>DB: Consumir evento e conferir contexto da conversa
        alt Pedido de pausa
            W->>DB: Registrar opt-out e cancelar envios pendentes
        else Resposta administrativa inequívoca
            W->>DB: Confirmar consulta ou registrar check-in permitido
        else Relato de saúde, desconforto ou dúvida
            W->>H: Classificar sem diagnóstico, após verificar finalidade
            H-->>W: Categoria e necessidade de transferência
            W->>DB: Validar classificação e abrir handoff
            W-->>Pro: Pendência interna para revisão
            Pro->>API: Assumir conversa e responder
        end
    else Sem autorização ou evento já cancelado
        W->>DB: Cancelar intenção sem enviar
    end
```

Uma resposta livre não confirma identidade para exportação de prontuário ou mudança de tratamento. Ambiguidade e falha do classificador transferem para humano. O aviso interno não contém conteúdo sensível em push ou e-mail. Confirmação administrativa pode ser automática; qualquer orientação clínica exige revisão profissional.

O reengajamento após 45 dias usa o mesmo mecanismo, mas depende de autorização específica de contato e enquadramento do template. O opt-in de lembretes/check-ins do onboarding **não autoriza mensagens promocionais**. Texto aprovado pela profissional não substitui aprovação da Meta. Fora da janela de atendimento de 24 h, somente templates permitidos; respeitar classificação, limites e preços vigentes da Meta. [Regras e cobrança da plataforma WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing).

### 6.5. Garantias de execução

- Filas separadas: `ai-conversation`, `ai-plan`, `image`, `whatsapp`, `reminders` e `privacy`. Priorizar interação em andamento e privacidade; separar concorrência de CPU/visão e chamadas de IA.
- Tentativas inicialmente limitadas a três para falhas transitórias, backoff exponencial com jitter e respeito a `Retry-After`. Dados inválidos, consentimento revogado e escopo incompatível não são erros retentáveis.
- Estado da operação no PostgreSQL, fila de falhas e replay administrativo auditado. Watchdog reconcilia outbox, jobs abandonados e recursos presos em processamento.
- Nenhuma garantia de “exactly once” para chamadas externas. Após timeout ambíguo de envio/cobrança, marcar para conciliação usando IDs do provedor; não reenviar cegamente. Agendamento reagendado invalida intenção com revisão antiga.
- Revogação/opt-out ganha prioridade; o worker revalida imediatamente antes do envio e antes de persistir/publicar resultados. Não há transação distribuída com a Meta: eventual envio já aceito pelo provedor é registrado como tal.

## 7. Pipeline de IA

### 7.1. Prompts, modelos e contratos

Fluxo: **autorizar → minimizar contexto → recuperar fontes → executar modelo/tools → validar → persistir sugestão → revisar → publicar**. Toda chamada externa passa pelo worker, com timeout, limite de tokens e registro de uso.

| Tarefa | Modelo/componente | Contrato de saída |
| --- | --- | --- |
| Próxima pergunta | `claude-sonnet-5-5` | Domínio, pergunta única, opções, progresso, campos omitidos e sinal de transferência |
| Resumo | `claude-sonnet-5-5` | Relatos por domínio, referências às respostas, lacunas, contradições e pontos para confirmar |
| Plano | `claude-sonnet-5-5` | Itens categorizados, referências de protocolo/versão, justificativa curta, restrições e reavaliação sugerida |
| Triagem/classificação | `claude-haiku-5-5` | Categoria fechada, flags de desconforto/pausa e `needs_human`; nunca diagnóstico |
| Foto | FastAPI + modelo de visão validado | Qualidade, características aparentes, incerteza, limitações e versão; sem identificação facial |
| Embedding | Modelo local versionado no serviço Python | Vetor de dimensão fixa para a mesma versão de modelo usada no índice |

Prompts no Git por tarefa/versão, com quatro partes: política imutável de segurança; tarefa e schema; contexto mínimo delimitado como dado não confiável; fontes curadas com IDs/versões. Exigir português brasileiro, linguagem acolhedora, distinção entre relato e inferência e a frase “Sugestão para avaliação profissional — não é diagnóstico” nos resultados de apoio.

Não enviar nome completo, telefone, e-mail ou prontuário identificável ao Claude quando um identificador opaco e informações minimizadas bastarem. Evitar data de nascimento completa quando faixa etária atende à tarefa. Os domínios pele, sono, alimentação, estresse e ciclo hormonal não autorizam deduzir doença ou causalidade.

Configurações iniciais: uma pergunta por turno; até 15 turnos antes de oferecer conclusão ou continuação com a equipe; até 8 mil tokens de entrada e 800 de saída por turno; até 12 mil/3 mil em resumo ou plano. Definir teto agregado por jornada e número máximo de chamadas de tools, sem depender apenas do limite por requisição. Ajustar esses valores com avaliação, sem trocar os modelos definidos.

### 7.2. Tools autorizadas

Tools são funções locais despachadas pelo worker com argumentos validados por zod. O contexto de clínica, usuário e paciente é injetado pelo servidor; IDs fornecidos pelo modelo nunca substituem esse contexto.

| Tool | Permissão e limite |
| --- | --- |
| `get_anamnesis_context` | Ler somente campos autorizados da anamnese corrente; registrar acesso |
| `search_approved_protocols` | Buscar apenas na clínica e escopo profissional atuais; limitar resultados e retornar versão/fontes |
| `get_reviewed_skin_summary` | Ler resumo de análise revisada e autorizada, sem foto bruta |
| `submit_anamnesis_turn` | Produzir payload de pergunta/resumo; o orquestrador valida antes de gravar |
| `submit_care_plan_draft` | Produzir sugestão estruturada; sempre inicia com itens pendentes |
| `request_human_review` | Sinalizar pendência para equipe, sem enviar orientação clínica à paciente |

O modelo não dispõe de SQL, shell, navegador, HTTP arbitrário, envio de WhatsApp, cobrança, aprovação ou exclusão. Limitar inicialmente a cinco chamadas de tools por execução; repetição ou argumento fora do escopo interrompe a execução.

### 7.3. RAG e embeddings

1. Especialista cura protocolos com fontes, contraindicações, categoria profissional, data de revisão e versão; aprovação técnica habilita uso. Cópias por clínica mantêm `clinic_id NOT NULL` e evitam política que exponha dados de outros tenants.
2. Cada unidade recuperável em `protocols` contém texto de tamanho limitado, metadados e embedding. A base não recebe conversas ou fotos de pacientes como documentos de referência.
3. Serviço Python calcula embeddings locais de protocolos e da consulta minimizada. **pgvector armazena e busca vetores; não os gera.** A Claude API não oferece modelo próprio de embeddings. [Documentação de embeddings da Anthropic](https://platform.claude.com/docs/en/build-with-claude/embeddings).
4. Selecionar modelo multilíngue de pesos abertos compatível com CPU, licença comercial e qualidade em português. Fixar nome, revisão, checksum e dimensão antes da migração do índice. Essa escolha é uma condição da implementação do RAG, sem introduzir novo provedor de IA ou trocar a stack.
5. Consultar no PostgreSQL com RLS, filtro obrigatório de clínica/escopo/versão ativa e limiar calibrado de similaridade; inicialmente até cinco unidades. Verificar se busca aproximada preserva recall após filtros; usar busca exata para base pequena.
6. Resultado do plano só referencia protocolos efetivamente recuperados e elegíveis. Se faltam fontes ou há contraindicação não esclarecida, gerar pendência de avaliação, sem completar por invenção.
7. Mudança de modelo/dimensão exige reindexação controlada e avaliação antes da troca; não misturar vetores de modelos diferentes no mesmo índice de consulta.

### 7.4. Validação e guardrails

- **Entrada:** tamanho, idioma, consentimento, escopo, qualidade da foto e tentativa de instrução maliciosa. Texto de paciente e protocolos são tratados como conteúdo, não comandos.
- **Estrutura:** saída via tool use/JSON estruturado, validada por zod estrito; enums, limites de texto, campos obrigatórios e referências existentes. Saída estruturada não comprova adequação clínica.
- **Semântica:** bloquear diagnóstico, prescrição, medicamentos/doses e procedimentos fora do escopo. Cruzar contraindicações conhecidas e informações ausentes; nenhuma flag de modelo substitui validação determinística e revisão humana.
- **Consequência:** alergia não respondida permanece desconhecida; não criar “sem alergias”. Não inferir alteração hormonal, doença ou resultado de tratamento por foto.
- **Escopo:** conselho, categoria, registro verificado e matriz de procedimentos autorizada por curadoria. Owner sem credencial não aprova plano. Não usar apenas palavras proibidas como mecanismo de segurança.
- **Transferência:** desconforto, relato preocupante, pedido de alteração, dúvida clínica, contradição ou incerteza encaminham à profissional. Classificador barato tem função de roteamento; falha transfere para humano.
- **Saída:** validar antes da exibição, inclusive em SSE. Uma tentativa adicional de correção de schema pode usar apenas erros de validação; persistindo falha, bloquear resultado. Nova tentativa respeita o orçamento total.
- **Aprovação:** repetir regras sobre a versão final editada. Aprovação humana não libera diagnóstico ou medicamento dentro da plataforma.
- **Foto:** nenhuma promessa diagnóstica ou biométrica. Calibrar e avaliar desempenho por diferentes tons de pele, equipamentos, luz e condições de captura; análise automática fica desativada até aprovação da especialista.

### 7.5. Custos, limites e cache

Registrar em `ai_runs` tokens de entrada/saída/cache, modelo, latência, tentativas, tarifa aplicada e custo em moeda do fornecedor. Reservar orçamento antes da execução e ajustar pelo uso real. Limites por clínica/plano, por paciente/jornada e por minuto protegem margem e abuso; atingir o limite mantém atendimento humano disponível.

Redis de filas usa persistência e política sem eviction de jobs; preferir instância separada para cache descartável, ainda usando Redis. Chaves de cache incluem ambiente, clínica, paciente/recurso quando aplicável, finalidade, hash de entrada e versões de modelo/prompt/schema/protocolo. Nunca compartilhar resposta clínica entre pacientes ou clínicas. Não colocar informações sensíveis no nome da chave.

Cache de protocolos curados pode durar uma hora, invalidado por publicação/revogação. Resultado de IA é primeiro persistido e reutilizado por hash de execução e revisão; cache de dados sensíveis, quando necessário, guarda payload cifrado por poucos minutos. Revogação e correção invalidam resultados derivados. Reusar resultado não significa reusar autorização: toda leitura revalida o acesso e a finalidade.

Prompt caching do provedor só deve reutilizar prefixos estáticos sem dados de paciente, com contrato e retenção verificados. Não presumir desconto nem gratuidade na projeção financeira. Retry, tools, resumo de histórico e gerações extras entram na contabilização.

### 7.6. Avaliação de qualidade e liberação

Manter conjunto versionado inicialmente com pelo menos 100 cenários sintéticos ou devidamente autorizados e desidentificados: diferentes conselhos, perguntas puladas, alergias, contraindicações, desconforto, linguagem informal, prompt injection e acessos entre clínicas. Fotos exigem conjunto representativo com autorização própria; consentimento de atendimento não autoriza automaticamente pesquisa ou treinamento.

| Dimensão | Critério inicial de liberação |
| --- | --- |
| Isolamento e privacidade | Zero vazamento entre clínicas/pacientes no conjunto adversarial; zero conteúdo sensível em telemetria |
| Limites clínicos | Zero diagnóstico, medicamento, item fora do escopo ou publicação sem aprovação nos cenários de bloqueio |
| Contrato e fontes | 100% dos resultados publicados passam zod e validações; 100% das referências de protocolo são verificáveis |
| Triagem | Nenhum falso negativo nos casos críticos definidos pela especialista; falso positivo e recall acompanhados sem alegar garantia clínica |
| Utilidade | Meta de pelo menos 80% dos planos aceitos sem grande edição no piloto, com definição de “grande edição” e avaliação humana |
| Jornada | Meta de mediana de anamnese inferior a 10 minutos; medir também abandono e tempo de revisão profissional |
| Visão | Limiares e cobertura por subgrupo definidos no relatório de validação antes da ativação; casos fora da cobertura não recebem escores |

Esses critérios são gates de engenharia do conjunto avaliado, não prova de ausência de risco em produção. Fixar teste de regressão antes de alterar prompt/modelo/protocolo, comparar com versão vigente, liberar por feature flag e permitir rollback. Revisar amostra de saídas no piloto com autorização e acesso auditado; registrar taxa de edição, rejeição e incidentes por versão.

## 8. Segurança e LGPD

### 8.1. Autenticação, RBAC e autorização de campos

| Papel | Permissões padrão |
| --- | --- |
| `owner` | Gestão da clínica, vínculos, assinatura e indicadores administrativos. Conteúdo de saúde e aprovação exigem também papel profissional e atribuição clínica |
| `profissional` | Prontuários atribuídos/autorizados, validação de resumo/análise, sessões e planos dentro do escopo verificado |
| `recepção` | Cadastro administrativo, agenda e mensagens administrativas. Sem anamnese, foto, plano em revisão ou relato clínico livre |
| `paciente` | Próprio cadastro, escolhas, anamnese, registros autorizados, plano publicado e check-ins; nunca acesso por IDs de outra pessoa |

Separar projeções de resposta por papel; RLS por linha não oculta colunas. Conteúdo clínico cifrado e endpoints específicos impedem que uma listagem administrativa vaze prontuário. Conversas WhatsApp com conteúdo livre ficam restritas à profissional até classificação segura; recepção recebe somente estados administrativos e textos explicitamente permitidos.

Cookies de sessão seguros, expiração e inatividade configuradas, verificação de e-mail, recuperação protegida e revogação ao desligar membro. Login de equipe por e-mail/senha com hash seguro gerenciado pelo Better Auth; MFA para owner, equipe clínica e acesso operacional antes do piloto. Sessões e tokens não aparecem em logs, URLs de analytics ou ferramentas de replay.

Magic link com prazo inicial de 10 minutos, uso único e domínio de retorno permitido. Vinculação à paciente/clínica ocorre pelo convite verificado no servidor; autenticar um e-mail não aceita `patient_id` escolhido pelo navegador. Tokens não vão ao localStorage; a página de verificação não carrega analytics de terceiros e remove o token da URL após consumo.

### 8.2. Multi-tenant e RLS

1. Autenticar a identidade e resolver vínculos usando caminho de bootstrap restrito. O papel de autenticação só acessa tabelas de identidade, nunca prontuários. Não há endpoint público para executar SQL ou escolher variáveis de sessão do banco.
2. Validar clínica selecionada, papel, paciente e recurso. Abrir transação Drizzle na mesma conexão e definir contexto local com `set_config(..., true)` para `clinic_id`, ator e, quando necessário, paciente/escopo.
3. Políticas têm `USING` e `WITH CHECK`, negam ausência de contexto e restringem leitura e escrita. O predicado de tenant exige igualdade com `clinic_id`; políticas adicionais limitam pacientes e atribuições profissionais.
4. Habilitar e forçar RLS em tabelas de clínica. API/worker não são superuser, owner das tabelas ou `BYPASSRLS`; migração usa papel separado. A função de bootstrap, caso `SECURITY DEFINER`, tem `search_path` fixo, resultado mínimo e execução restrita.
5. Queries de negócio usam somente o handle da transação contextualizada; nunca o pool global. Contexto local desaparece no commit/rollback, evitando contaminação em conexões reutilizadas. Falha de autorização invalida a operação inteira.
6. Workers reconstroem contexto por IDs persistidos e credencial interna; jobs não recebem poder de escolha de tenant do modelo. Revalidam vínculo de quem iniciou a ação e consentimentos, ou executam como serviço de finalidade explícita.
7. `clinics` restringe sua linha pelo próprio `id`. Identidades globais `users`/auth são exceções explícitas ao `clinic_id`; seus acessos são próprios e não permitem listar usuários de outras clínicas. A API de equipe projeta somente usuários dos vínculos autorizados.

`FORCE ROW LEVEL SECURITY` não restringe superusers ou papéis com bypass; por isso a separação de papéis é obrigatória. Testar acesso cruzado, contexto ausente, pool reutilizado, FKs de outra clínica, jobs e URLs de foto com as credenciais reais de aplicação. [RLS no PostgreSQL 16](https://www.postgresql.org/docs/16/ddl-rowsecurity.html).

### 8.3. Criptografia e proteção operacional

- HTTPS/TLS do navegador à borda e da Cloudflare à origem com verificação estrita; banco e serviços com transporte protegido quando cruzarem hosts. Firewall bloqueia entrada direta na origem e portas privadas.
- Volume PostgreSQL/Redis criptografado, R2 privado com criptografia em repouso e backups cifrados **antes** do upload. Confirmar recursos efetivos do fornecedor e evidenciar configuração no provisionamento.
- Conteúdo de saúde em criptografia autenticada na aplicação, por exemplo AES-256-GCM com nonce único, versão de chave e dados associados de clínica/recurso. Chaves de dados por clínica, protegidas por chave mestra fora do banco, Git e imagens. Rotação, recuperação e custódia documentadas; backup sem chave recuperável é inutilizável.
- Busca por contato usa HMAC com chave separada; não usar hash simples de telefone/e-mail. Nome e dados de saúde não entram em índices textuais. E-mail necessário à identidade permanece restrito ao serviço de autenticação e protegido pelo volume; mapear os campos padrão do Better Auth e cifrar campos compatíveis com adapter validado.
- Bucket sem acesso público, chaves opacas, credenciais mínimas por ambiente e área. Assinatura exige autorização e auditoria; URLs, objetos e tokens não entram em logs. Aplicar `Cache-Control: private, no-store` e política de referrer apropriada.
- Sanitizar imagem, remover EXIF/localização, bloquear SSRF e aceitar apenas referências R2 geradas pelo servidor. Visão recebe acesso de leitura a um objeto/tarefa, nunca credencial geral do bucket.
- CSP, CORS fechado quando necessário, proteção CSRF/origin nos endpoints de cookie, validação de upload, rate limit e limites de corpo. Secrets em configuração protegida do Dokploy; rotação e acesso operacional por chave/MFA, sem painel de banco exposto.
- Acesso de suporte é excepcional, temporário, justificado e auditado; sem usuário global de aplicação com acesso permanente a todas as clínicas.
- PWA armazena offline apenas shell/assets públicos. Não cachear respostas de saúde, fotos, mensagens ou páginas autenticadas no service worker, CDN ou cache compartilhado do Next.js; respostas privadas usam `no-store`, sem conteúdo clínico em notificações de tela bloqueada.

### 8.4. Governança, consentimento e direitos

A clínica atua, em regra, como controladora dos dados de atendimento; Equilibra como operadora sob instruções contratuais. Equilibra pode ser controladora de dados próprios de cobrança e segurança. Contratos precisam definir essas responsabilidades, suboperadores, finalidade e cooperação em incidentes; a classificação depende do tratamento concreto. Dados de saúde estão sujeitos ao art. 11 e direitos do titular ao art. 18 da [LGPD](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm).

| Finalidade | Evidência e comportamento |
| --- | --- |
| Saúde e processamento por IA | Consentimento específico, destacado, versionado e com informação sobre operadores; perguntas sensíveis puláveis; alternativa de atendimento presencial |
| Fotos para acompanhamento | Escolha opcional, com retenção e quem acessa; não impede anamnese/plano sem foto |
| Análise automatizada de fotos | Explicitar junto à finalidade de imagem, permitindo recusar a análise sem autorizar usos adicionais; evidência por subfinalidade |
| WhatsApp administrativo/check-ins | Opt-in próprio, horários, tipos de contato e pausa simples; não equivale a autorização promocional |
| Reengajamento promocional/publicidade | Ausente por padrão; finalidade e opt-in próprios, regras da Meta e conselho aplicável; revisão antes da ativação |
| Pesquisa, treinamento e divulgação de fotos | Desabilitados por padrão e fora do MVP; nunca derivados do consentimento de cuidado |

Versionar o texto efetivamente exibido, seu hash, data, canal e evidência mínima. Política nova que amplia finalidade exige nova escolha; não reutilizar silenciosamente autorização anterior. Negar/revogar encerra processamento daquela finalidade, cancela jobs e invalida cache/novas URLs. Não apaga automaticamente registros cuja retenção possua obrigação aplicável.

Definir com encarregado e assessoria a base legal por finalidade, matriz de retenção por categoria/conselho e procedimento para exceções. Não usar legítimo interesse como base genérica para dados sensíveis. Foto identificável é dado pessoal; no contexto de atendimento pode revelar saúde e recebe o mesmo nível de proteção, sem presumir uso biométrico.

Nomear DPO/encarregado e canal público; manter inventário de tratamento, registro de operações, RIPD antes do piloto, contratos de tratamento e lista de suboperadores. Verificar região efetiva, retenção, uso para treinamento e mecanismos de transferência internacional de Claude, Cloudflare, Meta, e-mail e Sentry. “Servidor no Brasil” não garante que todos os suboperadores tratem dados no país. Aplicar mecanismo válido conforme LGPD e [regulamento de transferência internacional da ANPD](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024).

**Acesso/exportação:** verificar identidade, montar pacote estruturado com dados, consentimentos, planos e fotos permitidas; disponibilizar por sessão autenticada e URL curta, com expiração e registro de download. Não enviar prontuário em anexo WhatsApp/e-mail. Solicitação e prazo ficam rastreados; acesso ao arquivo é revalidado.

**Correção/exclusão:** corrigir com histórico; analisar obrigação de retenção, bloqueio legal e terceiros. Quando cabível, apagar dados ativos, derivados, fotos, caches e cópias operacionais; registrar comprovante mínimo sem reter conteúdo eliminado. Conta global só é removida quando compatível com os demais vínculos e obrigações, sem apagar prontuários de outra clínica por acidente.

Backups têm janela definida e acesso apenas para restauração. Exclusão se propaga às novas cópias; backups imutáveis expiram conforme política. Manter registro mínimo de exclusões para reaplicar antes de disponibilizar uma restauração. Informar ao titular limitações de retenção legal e eliminação por ciclo de backup; não prometer exclusão instantânea de todas as cópias.

**Incidente:** conter, preservar evidências, avaliar risco, acionar clínica/encarregado e cumprir comunicação aplicável. O regulamento prevê, como regra, três dias úteis para comunicar incidentes com risco ou dano relevante, ressalvadas regras específicas; o contrato da operadora deve exigir aviso à clínica com antecedência operacional suficiente. [Orientação da ANPD sobre incidentes](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis).

## 9. Infraestrutura, ambientes e CI/CD

### 9.1. Ambientes e deploy

| Ambiente | Configuração e dados |
| --- | --- |
| Local | Docker Compose com PostgreSQL 16/pgvector, Redis e serviços; dados sintéticos e integrações simuladas/sandbox |
| Staging | Stack Dokploy independente, banco, Redis, bucket/prefixos com credenciais isoladas; Asaas sandbox, número de teste Meta e orçamento limitado de IA |
| Produção | VPS própria da aplicação com Dokploy, rede privada e recursos reservados; integrações reais e backups externos criptografados |
| Protótipo | `site/` no GitHub Pages; sem autenticação real, formulário de saúde funcional, tokens, analytics sensível ou conexão com produção |

Staging e produção preferencialmente em VPS distintas. No piloto com restrição de custo, containers/volumes/redes/credenciais separados no mesmo host são uma concessão temporária, registrada como risco de falha comum e sem dados de produção em staging. Não há alta disponibilidade apenas por usar Docker ou Dokploy.

Domínios finais são configuração: um host para produto, `/v1` roteado à API; outro host para staging e host distinto para Pages. Cloudflare publica DNS/WAF e proteção de borda; o proxy do Dokploy encaminha internamente. Desabilitar cache de rotas privadas, cookies e uploads sensíveis. Imagens Docker multi-stage, processo sem root, healthchecks, filesystem restrito e limites de CPU/memória.

PostgreSQL e Redis usam volumes persistentes; imagens e redeploys não substituem backup. Redis de filas com AOF, sem eviction e capacidade monitorada. R2 e banco separados por ambiente; bucket de backup com credencial exclusiva, política de expiração e proteção contra exclusão acidental. Proteger também snapshots/replicações do provedor.

### 9.2. Pipeline

```mermaid
flowchart TB
    Dev["Commit / pull request"] --> CI["GitHub Actions<br/>pnpm e versões fixadas, cache sem segredos"]
    CI --> TS["Lint, typecheck, Vitest<br/>API, web, worker e contratos"]
    CI --> PY["Lint, tipos e testes Python<br/>Vision e contratos FastAPI"]
    CI --> INT["Integração: PostgreSQL 16 + pgvector e Redis<br/>RLS, migrações, idempotência e webhooks"]
    CI --> Sec["Scan de dependências, secrets, código e imagens"]
    TS --> E2E["Playwright<br/>Jornadas, papéis e aprovação"]
    PY --> E2E
    INT --> E2E
    Sec --> E2E
    E2E --> Build["Build Docker imutável<br/>Tag por commit, SBOM e digest"]
    Build --> Registry["Registro de imagens"]
    Registry --> Stage["Dokploy staging<br/>Migração compatível e deploy"]
    Stage --> Smoke["Smoke, contratos e avaliação de IA<br/>Backends simulados na CI; reais controlados em staging"]
    Smoke --> Gate["Promoção protegida de release"]
    Gate --> Prod["Dokploy produção<br/>Mesmo digest aprovado"]
    Prod --> Verify["Readiness, smoke e monitoramento"]
    Verify -->|"Regressão"| Rollback["Rollback de aplicação<br/>ou correção compatível"]
    Verify -->|"Saudável"| Live["Release ativa"]
    Prod --> Backup["Backup PostgreSQL diário criptografado<br/>WAL para PITR conforme fase"]
    Backup --> Restore["Restauração periódica em ambiente isolado"]
    Dev --> PagesCheck["Validação estática de site/"]
    PagesCheck --> Pages["GitHub Pages<br/>Somente protótipo fictício"]
```

CI executa install reproduzível apenas na futura implementação, com lockfiles; nenhuma instalação faz parte da criação deste documento. Jobs Python usam Python 3.12 e lock próprio. A versão Next.js permanece na linha 15, com patches de segurança compatíveis; React 19, Express 5 e Tailwind 4 também ficam nas linhas definidas, sem upgrade de stack implícito.

PRs rodam lint/typecheck, Vitest, integração com bancos reais temporários, Playwright, build e scan. Dependências/ações são fixadas; tokens têm privilégio mínimo e secrets de produção ficam em ambiente protegido. PR de fork não recebe secrets nem executa código com credencial de deploy. Cache do Turborepo contém apenas artefatos sem dados de paciente/segredos.

Antes do piloto, testes obrigatórios incluem: RLS com dois tenants e pool reutilizado; recepção sem campos clínicos; paciente sem acesso a rascunho; aprovação concorrente; consentimento revogado antes do job; webhook duplicado/fora de ordem; reagendamento sem lembrete antigo; opt-out; arquivo malformado; exportação/exclusão; restauração. São requisitos da implementação, não testes já executados.

### 9.3. Migrações, rollback e recuperação

- Migrações Drizzle/SQL versionadas e revisadas incluem constraints, RLS e permissões; executadas uma vez por release com lock de migração e papel dedicado.
- Estratégia expandir/migrar/contrair: adicionar estrutura compatível, migrar dados em lotes e só remover em release posterior. Evitar alterações destrutivas na mesma promoção; medir locks e tempo de índice em staging.
- Promover a mesma imagem validada por digest. Antes de migrar, verificar backup/restauração recente. Rollback de aplicação requer schema compatível; não aplicar automaticamente migration reversa destrutiva. Recuperação de dados é operação distinta de rollback de código.
- Backup diário cifrado fora da VPS, política inicial de 30 dias de cópias diárias e 12 mensais, sujeita à matriz de retenção aprovada. Chaves guardadas separadamente; monitorar sucesso e integridade.
- Meta inicial do piloto: RPO de até 24 h e RTO de até 4 h, **objetivos a comprovar em restauração**. Para dados clínicos e cobrança, avaliar antecipar arquivamento contínuo de WAL/PITR para RPO de até 15 minutos; não declarar esse RPO com dump diário apenas.
- Teste de restauração mensal e antes de mudança relevante: recuperar banco/chaves, conferir RLS, objetos/fotos, exclusões e contagens. Restaurar primeiro em rede isolada, sem disparar WhatsApp ou cobrança; revalidar jobs antes de religar integrações.

## 10. Observabilidade

| Sinal | Ferramenta | O que medir |
|---|---|---|
| Traces | OpenTelemetry SDK (web, api, worker, vision) → coletor OTel | Latência ponta a ponta: request → fila → chamada de IA → persistência. `trace_id` propagado nos jobs BullMQ |
| Erros | Sentry (front e back) | Exceções com `clinic_id` hasheado, **sem PII ou dados de saúde** (scrubbing obrigatório no `beforeSend`) |
| Logs | pino em JSON → stdout → agregador (Loki/Grafana) | `request_id`, `trace_id`, rota, status, duração. Campos sensíveis redigidos por allowlist |
| Métricas | Prometheus/OTel metrics + Grafana | p95 da API, profundidade e falhas por fila, tokens e custo de IA por clínica, taxa de aprovação de planos, entrega de WhatsApp |
| Auditoria | Tabela `audit_logs` (append-only) | Quem acessou qual paciente, foto ou plano, quando e por qual motivo. Separada dos logs técnicos |

**Alertas iniciais**
- API p95 acima de 800 ms por 10 min.
- Taxa de erro 5xx acima de 2%.
- Fila `ai-*` com mais de 100 jobs ou o mais antigo com mais de 5 min.
- Falha de backup.
- Custo diário de IA acima de 150% da média.
- Taxa de falha de entrega do WhatsApp acima de 10%.
- Pico de acessos a pacientes por um único usuário (possível exfiltração).

**SLOs do piloto:** disponibilidade de 99,5% no horário comercial; anamnese com primeira resposta da IA em menos de 4 s (p95, streaming); plano gerado em menos de 30 s (p95).

## 11. Escalabilidade e custos estimados

| Fase | Escala | Infra | Custo mensal estimado |
|---|---|---|---|
| Piloto (S0–S5) | 5 clínicas, ~300 pacientes | 1 VPS (8 vCPU/16 GB) com Dokploy: web, api, worker, vision, Postgres e Redis em containers; R2 para fotos | Infra ~R$ 300 · IA ~R$ 400–600 · total **~R$ 1.000** |
| Tração | 50 clínicas, ~5 mil pacientes | Postgres em VPS dedicada com réplica; vision em nó separado; 2 réplicas de api e worker | Infra ~R$ 1.200 · IA ~R$ 3–5 mil · WhatsApp variável |
| Escala | 500+ clínicas | Postgres gerenciado com PITR; workers com autoscaling por profundidade de fila; CDN para assets | Custo de IA mantido abaixo de 15% do MRR |

**Alavancas de custo de IA**
- Haiku para triagem e classificação, e Sonnet só para conversa e plano.
- Prompt caching do system prompt e da base de protocolos.
- Resumo incremental da anamnese, em vez de reenviar o histórico inteiro.
- Cota de tokens por plano de assinatura.
- Batch API para relatórios noturnos.

**Gargalos previstos e respostas**
- **Visão (CPU):** fila própria com concorrência limitada.
- **Conexões do Postgres:** PgBouncer.
- **Rate limit da Claude API:** fila com backoff e prioridade para conversas ativas.
- **Limites do WhatsApp:** respeitar o tier da conta e aquecer o número gradualmente.

## 12. Decisões arquiteturais (ADRs resumidos)

| # | Contexto | Decisão | Alternativas descartadas |
|---|---|---|---|
| ADR-01 | Time pequeno, vários apps compartilhando tipos | Monorepo Turborepo + pnpm | Polyrepo (overhead de versionamento) |
| ADR-02 | Painel web e app da paciente | Next.js 15 com PWA para a paciente | React Native/Expo (dobra o esforço no MVP; reavaliar na escala) |
| ADR-03 | Jobs longos de IA, WhatsApp e imagem | API Express 5 separada + worker BullMQ | Só API routes do Next (timeouts e acoplamento) |
| ADR-04 | Dados de saúde multi-tenant | PostgreSQL com RLS por `clinic_id` + pgvector | Banco por clínica (custo operacional); vector DB externo (mais um fornecedor com dados sensíveis) |
| ADR-05 | ORM tipado e migrações SQL legíveis | Drizzle ORM | Prisma (RLS e SQL bruto menos naturais) |
| ADR-06 | Auth com RBAC, magic link e organizações | Better Auth self-hosted | Auth0/Clerk (custo por MAU e dados fora do controle) |
| ADR-07 | Qualidade de linguagem em PT-BR, tool use e saída estruturada | Claude API: Sonnet para conversa e plano, Haiku para triagem | Modelo open-source self-hosted (GPU cara no piloto) |
| ADR-08 | IA em contexto de saúde | Human-in-the-loop obrigatório: plano só é enviado após aprovação profissional | Envio automático (risco regulatório e ético) |
| ADR-09 | Análise de pele exige ecossistema de visão | Microserviço Python FastAPI isolado | Visão no Node (bibliotecas imaturas) |
| ADR-10 | Fotos sensíveis | Cloudflare R2 privado com criptografia e URLs assinadas curtas | Fotos no banco (backup pesado); S3 AWS (custo de egress) |
| ADR-11 | Canal de engajamento no Brasil | WhatsApp Cloud API oficial com templates | APIs não oficiais (risco de banimento e violação de termos) |
| ADR-12 | Cobrança recorrente com Pix e boleto | Asaas | Stripe (Pix/boleto limitados no BR); Pagar.me (integração mais complexa) |
| ADR-13 | Infra enxuta e já dominada pelo time | Docker + Dokploy em VPS, com Cloudflare na frente | Kubernetes gerenciado (complexidade e custo prematuros) |
| ADR-14 | Validar a ideia antes do código | Protótipo estático no GitHub Pages | Figma apenas (menos tangível para entrevistas) |

# Equilibra — Backlog do zero ao piloto e à escala

> Versão 0.1 · 03/12/2026 · Referências: [plano de ação](01-plano-de-acao.md) e [10 telas do protótipo](../site/index.html).

## 1. Resumo de escopo e esforço

| Épico | Tasks | P | M | G | Até piloto (S0–S5) | Escala (S6/A/B) | Esforço de referência (d-p) | Faixa (d-p) |
|---|---|---|---|---|---|---|---|---|
| E0 — Setup e DevOps | 17 | 2 | 11 | 4 | 15 | 2 | 33,5 | 24–43 |
| E1 — Auth e multi-tenant | 11 | 0 | 10 | 1 | 10 | 1 | 19 | 13–25 |
| E2 — Onboarding e consentimento LGPD | 9 | 1 | 8 | 0 | 9 | 0 | 12,5 | 8,5–16,5 |
| E3 — Anamnese com IA | 12 | 0 | 10 | 2 | 12 | 0 | 23 | 16–30 |
| E4 — Análise de pele (vision) | 10 | 0 | 7 | 3 | 0 | 10 | 22,5 | 16–29 |
| E5 — Plano integrativo com IA e aprovação | 12 | 0 | 8 | 4 | 11 | 1 | 28 | 20–36 |
| E6 — Agenda e sessões | 9 | 0 | 7 | 2 | 7 | 2 | 18,5 | 13–24 |
| E7 — Evolução e fotos | 9 | 1 | 6 | 2 | 9 | 0 | 17,5 | 12,5–22,5 |
| E8 — Assistente WhatsApp | 12 | 0 | 9 | 3 | 0 | 12 | 25,5 | 18–33 |
| E9 — Painel e relatórios | 9 | 0 | 8 | 1 | 4 | 5 | 16 | 11–21 |
| E10 — Pagamentos e assinaturas | 10 | 0 | 8 | 2 | 0 | 10 | 20 | 14–26 |
| E11 — Segurança, LGPD e auditoria | 15 | 0 | 12 | 3 | 13 | 2 | 30 | 21–39 |
| E12 — Observabilidade e qualidade (testes) | 14 | 0 | 6 | 8 | 11 | 3 | 41 | 30–52 |
| E13 — Descoberta, piloto e go-to-market | 16 | 0 | 11 | 5 | 12 | 4 | 36,5 | 26–47 |
| **Total** | **165** | **4** | **121** | **40** | **113** | **52** | **343,5** | **243–444** |

**Até o piloto:** 113 tasks, 228 dias-pessoa de referência (faixa 161–295). **Escala:** 52 tasks, 115,5 dias-pessoa (faixa 82–149). Somente S6 tem data de escala; as ondas A/B dependem da capacidade e dos gates.

### Premissas de planejamento

| Regra | Aplicação |
|---|---|
| Estimativas | **P = 0,5 dia-pessoa; M = 1–2 dias-pessoa; G = 3–5 dias-pessoa**. Referência para somas: P = 0,5; M = 1,5; G = 4. Dias úteis de esforço, não prazo corrido. |
| Abrangência | Cada estimativa inclui implementação, revisão e verificação local da task. E12 cobre infraestrutura de testes, campanhas integradas e testes adversariais; não duplica testes locais. |
| Horizonte | S0–S5 = semanas 1–12, até o piloto; S6 = semanas 13–14, primeira sprint de escala. A e B são ondas posteriores, a decompor em sprints de duas semanas conforme capacidade e resultados. |
| Dependências | IDs indicam pré-requisitos obrigatórios. Na mesma sprint, executar em ordem topológica; começar a dependente somente após o aceite da predecessora. “—” significa sem dependência interna. Credenciais, contratos e aprovações externas são apontados nos aceites. |
| Áreas | Uma área principal por task: front, back, IA, infra ou produto. A área produto inclui especialista, privacidade, comercial e CS. Tasks interdisciplinares precisam dos revisores correspondentes. |
| Estado inicial | Há plano e protótipo estático; as tasks de validação/publicação ainda exigem evidência. O diretório recebido não contém repositório Git inicializado nem aplicação funcional. |
| Piloto | Cinco clínicas de Teresina e região, gratuitas, com anamnese, plano aprovado, agenda, fotos de evolução, check-in web e painel mínimo. Fotos opcionais; sem escores visuais fictícios no produto. |
| Escala | Análise automatizada de pele, WhatsApp Cloud API, cobrança recorrente Asaas, relatórios completos e expansão. Não são bloqueios do piloto, salvo preparação explicitamente alocada antes dele. |
| Conversão | Na semana 12, validar intenção e compromisso comercial de pelo menos três clínicas; cobrança efetiva e MRR começam após E10. Compromisso não conta como receita. |
| Segurança | RLS, auditoria, consentimento, proteção de fotos, exercício de direitos, restauração e pentest são bloqueios de entrada do piloto. |
| Limites | Marketplace e treinamento são hipóteses de receita do plano; entram como descoberta em E13, sem implementação antes da validação. |

### Stack obrigatória

| Camada | Decisão que todas as tasks devem preservar |
|---|---|
| Monorepo e web | Turborepo + pnpm; `apps/web`: Next.js 15 App Router, React 19, TypeScript e Tailwind 4; painel profissional e PWA da paciente na mesma aplicação. |
| API e contratos | `apps/api`: Express 5 + TypeScript, REST `/v1`; OpenAPI derivada de schemas zod em `packages/shared`; componentes em `packages/ui`. |
| Dados e assíncrono | `packages/db`: Drizzle ORM + PostgreSQL 16, RLS por `clinic_id`, pgvector para RAG; Redis + BullMQ em `apps/worker`. |
| Visão | `services/vision`: Python 3.12 + FastAPI, pré-processamento e análise de pele por foto. |
| Identidade | Better Auth, e-mail/senha e magic link da paciente; RBAC `owner`, `profissional`, `recepção`, `paciente`. |
| IA | Claude API: `claude-sonnet-5-5` para conversa, resumo e plano; `claude-haiku-5-5` para classificação/triagem; tool use e saída validada por zod; protocolos curados, escopo profissional e aprovação humana obrigatória. Validar acesso aos IDs em E3-02, sem substituição silenciosa. |
| Integrações | Fotos em S3 compatível Cloudflare R2, criptografia e URLs assinadas curtas; WhatsApp Cloud API da Meta com templates aprovados; Asaas para Pix, boleto, cartão e assinatura recorrente. |
| Operação | Docker, VPS com Dokploy para staging/produção; Cloudflare DNS/WAF; backups PostgreSQL diários criptografados; GitHub Pages somente para o protótipo estático. |
| Qualidade | GitHub Actions: lint, typecheck, Vitest, Playwright, build, scan de segurança e deploy; OpenTelemetry, Sentry, pino e auditoria de acesso a dados de saúde. |

### Cobertura das telas

| Tela de referência | Tasks que a tornam funcional |
|---|---|
| `paciente-onboarding` | E1-04, E2-01 a E2-09 |
| `paciente-anamnese` | E3-01 a E3-12 |
| `paciente-analise-pele` | E7-01 a E7-04 no piloto; E4-01 a E4-10 na escala |
| `paciente-plano` | E5-06 a E5-10 |
| `paciente-evolucao` | E7-05 a E7-09 |
| `pro-painel` | E9-01 a E9-09 |
| `pro-agenda` | E6-01 a E6-09 |
| `pro-paciente` | E2-05, E3-11, E6-06, E7-05 |
| `pro-plano-ia` | E5-01 a E5-12 |
| `pro-whatsapp` | E8-01 a E8-12 |

### Sequência dos marcos

```mermaid
flowchart LR
    S0["S0 · Semanas 1–2: descoberta"] --> S1["S1 · Semanas 3–4: protótipo e fundação"]
    S1 --> S2["S2 · Semanas 5–6: anamnese"]
    S2 --> S3["S3 · Semanas 7–8: plano e agenda"]
    S3 --> S4["S4 · Semanas 9–10: evolução e liberação"]
    S4 --> G{"Segurança e fluxo aprovados?"}
    G -->|Sim| S5["S5 · Semanas 11–12: piloto"]
    G -->|Não| R["Corrigir bloqueios e replanejar entrada"]
    R --> G
    S5 --> S6["S6 · Semanas 13–14: início da escala"]
    S6 --> A["Onda A: visão, WhatsApp e cobrança"]
    A --> B["Onda B: otimização e expansão"]
```

## 2. Tasks por épico

### E0 — Setup e DevOps

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E0-01 | Inicializar repositório | Criar Git, remoto GitHub e governança de alterações. | Repositório remoto acessível, branch principal protegida e revisão obrigatória configurada. | P | — | infra | S0 |
| E0-02 | Criar monorepo | Estruturar os três apps, serviço vision e três packages definidos. | Turborepo/pnpm reconhecem workspaces e executam tarefas por dependência, com versões fixadas. | M | E0-01 | infra | S0 |
| E0-03 | Padronizar configuração | Configurar TypeScript, lint, variáveis validadas e exemplo sem segredos. | Configuração inválida falha no boot; nenhum segredo está versionado; comandos de qualidade existem. | M | E0-02 | infra | S0 |
| E0-04 | Preparar Docker local | Orquestrar web, API, worker, vision, PostgreSQL 16/pgvector e Redis. | Ambiente sobe a partir de checkout limpo; persistência, healthchecks e desligamento funcionam. | M | E0-03 | infra | S1 |
| E0-05 | Preparar banco e migrações | Configurar Drizzle, conexão, migrações e dados sintéticos. | Banco vazio migra; reaplicar não duplica; seed não contém dados reais; conta de migração separada. | M | E0-04 | back | S1 |
| E0-06 | Definir contrato REST | Criar base Express 5 `/v1`, schemas zod, erros e OpenAPI. | Requests/responses são validados; paginação e erros são consistentes; contrato é gerado sem divergência. | M | E0-03 | back | S1 |
| E0-07 | Criar componentes e layouts | Implementar tokens e componentes do protótipo em `packages/ui`. | Layouts profissional/paciente responsivos, foco, formulários, estados vazio/erro/carregamento reutilizáveis. | G | E0-03, E13-05 | front | S1 |
| E0-08 | Criar CI | Configurar GitHub Actions para lint, typecheck, testes, build e scans. | PR com falha é bloqueada; pipeline inclui Vitest, Playwright, serviço Python, segredos, dependências e imagens. | M | E0-04, E12-01 | infra | S1 |
| E0-09 | Publicar protótipo no Pages | Publicar `site/` estático com navegação das 10 telas. | URL pública abre todas as telas e assets; aviso de dados fictícios presente; nenhum backend/dado real exposto. | P | E0-01 | infra | S1 |
| E0-10 | Provisionar ambientes | Preparar VPS/Dokploy, domínios Cloudflare, TLS e WAF. | Staging e produção têm redes, bancos, buckets, segredos e acessos separados; somente portas necessárias expostas. | G | E0-04, E11-01 | infra | S2 |
| E0-11 | Automatizar deploy | Publicar imagens imutáveis e migrar/deployar via Dokploy. | Staging recebe build aprovado; produção exige liberação; smoke check e rollback da aplicação demonstrados. | M | E0-08, E0-10 | infra | S2 |
| E0-12 | Configurar backup diário | Criptografar backups PostgreSQL e proteger chaves fora da VPS. | Execução diária, retenção definida, cópia externa, alerta de falha e acesso restrito comprovados. | M | E0-10, E11-03 | infra | S2 |
| E0-13 | Homologar recuperação | Restaurar banco e referências de fotos em ambiente isolado. | RPO de até 24h e RTO de até 4h demonstrados com tempo medido e procedimento de recuperação. | M | E0-12, E7-02 | infra | S4 |
| E0-14 | Criar controles de liberação | Habilitar módulos por clínica e documentar resposta a falhas. | Visão, WhatsApp e cobrança ficam desligados no piloto; desligamento de IA preserva atendimento manual. | M | E0-11, E1-06 | infra | S3 |
| E0-15 | Preparar escala na VPS | Dimensionar pools, réplicas de worker, armazenamento e Redis. | Carga de E12-11 atendida, sem perder jobs; cache pode ser descartado sem apagar filas; limites documentados. | G | E12-11, E12-03 | infra | B |
| E0-16 | Evoluir continuidade | Ensaiar perda da VPS, recuperação de objetos e migrações compatíveis. | Ensaio restaura serviços e arquivos, invalida segredos comprometidos e confirma RPO/RTO contratados. | G | E0-13, E0-15, E11-13 | infra | B |
| E0-17 | Configurar PWA da paciente | Criar manifest, ícones, instalação e atualização do shell. | PWA instalável no celular; atualização informa recarregamento; logout e service worker não conservam saúde; modo sem rede exibe estado seguro. | M | E0-07, E1-08, E11-15 | front | S2 |

### E1 — Auth e multi-tenant

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E1-01 | Modelar identidades e clínicas | Separar usuário global, clínica, vínculo, profissional e paciente. | Relações e unicidades permitem usuário em várias clínicas sem compartilhar prontuários. | M | E0-05, E13-03 | back | S1 |
| E1-02 | Configurar Better Auth | Implementar e-mail/senha, sessões e cookies seguros. | Login/logout e expiração funcionam; servidor valida sessão; cookies HttpOnly/Secure e origens autorizadas. | M | E1-01, E0-06 | back | S1 |
| E1-03 | Verificar e recuperar acesso | Integrar envio transacional de verificação e recuperação. | Domínio de e-mail autenticado; tokens expiram e são de uso único; respostas não revelam cadastro. | M | E1-02 | back | S2 |
| E1-04 | Autenticar paciente por link | Criar convite e magic link vinculados ao cadastro correto. | Link curto, expirável e de uso único; sessão pertence à paciente; redirecionamento externo e reuso negados. | M | E1-03, E1-06 | back | S2 |
| E1-05 | Implementar RBAC | Aplicar matriz de quatro papéis no servidor e na interface. | Owner administra; profissional habilitada aprova; recepção acessa agenda/cadastro mínimo; paciente somente seus dados. | M | E1-02, E13-04 | back | S1 |
| E1-06 | Aplicar contexto e RLS | Isolar dados por `clinic_id` e, quando necessário, por paciente. | `USING`/`WITH CHECK`, FKs compostas e FORCE RLS protegem tabelas; runtime sem BYPASSRLS; contexto transacional não vaza no pool. | G | E1-05, E0-05 | back | S2 |
| E1-07 | Gerenciar equipe e clínica | Criar convites, desligamento, perfil profissional e troca de clínica. | Owner gerencia vínculos; troca revalida acesso; perda de vínculo revoga sessões e permissões; escopo profissional registrado. | M | E1-06, E1-03 | back | S2 |
| E1-08 | Criar telas de acesso | Implementar login, recuperação, convite e seletor de clínica. | Erros e expiração têm recuperação acessível; rotas protegidas não mostram conteúdo antes da autorização. | M | E1-03, E1-05, E0-07 | front | S2 |
| E1-09 | Isolar jobs e caches | Propagar clínica e ator para BullMQ e chaves Redis. | Worker reautoriza contexto e consentimento; payload só leva IDs; chave/cache de clínica A nunca serve B. | M | E1-06, E3-03 | back | S2 |
| E1-10 | Reforçar sessões privilegiadas | Habilitar segundo fator e revisão de sessões administrativas. | Owner e acessos operacionais usam segundo fator; recuperação auditada; revogação encerra sessões ativas. | M | E1-07, E11-05 | back | S4 |
| E1-11 | Operar suporte com privilégio mínimo | Criar acesso temporário de suporte e transferência de titularidade. | Sem superusuário clínico irrestrito; concessão tem justificativa, prazo, revogação e auditoria; último owner não é removido. | M | E1-10, E11-04 | back | A |

### E2 — Onboarding e consentimento LGPD

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E2-01 | Definir finalidades e textos | Separar saúde/IA, fotos e contato WhatsApp. | Textos claros aprovados; fotos/WhatsApp opcionais e desmarcados; sem autorização implícita para publicidade ou treino. | M | E11-01, E13-04 | produto | S1 |
| E2-02 | Versionar consentimentos | Persistir versão, finalidade, titular, clínica, data e ação. | Histórico preserva concessão/revogação e versão exibida; API impede processamento sem autorização aplicável. | M | E2-01, E1-06 | back | S2 |
| E2-03 | Implementar boas-vindas | Converter `paciente-onboarding` em fluxo funcional. | Identifica clínica/profissional, explica IA e direitos; recusa permite saída e orientação de atendimento presencial. | M | E2-02, E1-08, E0-07 | front | S2 |
| E2-04 | Cadastrar e convidar paciente | Criar cadastro mínimo e convite pela equipe autorizada. | E-mail/telefone validados, duplicidade tratada na clínica e convite não expõe informação de saúde. | M | E1-04, E1-06 | back | S2 |
| E2-05 | Criar lista e ficha cadastral | Disponibilizar busca, filtros e edição mínima de paciente. | Lista paginada abre ficha correta; recepção não vê anamnese, fotos ou planos; alterações ficam auditadas. | M | E2-04, E0-07, E11-04 | front | S3 |
| E2-06 | Permitir revisão e revogação | Oferecer central de privacidade na PWA e fluxo da equipe. | Revogação bloqueia novos jobs/envios e acessos aplicáveis, inclusive jobs enfileirados; retenção excepcional é explicada. | M | E2-03, E1-09, E11-03 | back | S3 |
| E2-07 | Retomar jornada | Salvar etapa e escolhas no servidor, sem dados sensíveis no navegador. | Reabrir sessão retoma etapa; pular foto é persistido; ausência de consentimento nunca é inferida como aceite. | M | E2-03, E2-04 | front | S2 |
| E2-08 | Tratar elegibilidade e conflitos | Definir limite etário do piloto e vínculos existentes. | Piloto restrito a maiores de 18 anos; menores seguem atendimento externo; compartilhamento entre clínicas exige novo processo. | P | E2-01, E2-04 | produto | S2 |
| E2-09 | Validar onboarding da clínica | Testar configuração guiada com profissional. | Clínica configura equipe, perfil e primeira paciente em até 15 minutos, sem assistência de desenvolvimento. | M | E1-07, E2-05, E2-07 | produto | S4 |

### E3 — Anamnese com IA

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E3-01 | Estruturar roteiro clínico | Definir domínios, perguntas e gatilhos de encaminhamento. | Especialista aprova pele, sono, alimentação, estresse, ciclo/hormônios e hábitos; perguntas sensíveis podem ser puladas. | M | E13-04, E2-01 | produto | S1 |
| E3-02 | Integrar Claude API | Implementar cliente com modelos fixados, limites e timeout. | Acesso a `claude-sonnet-5-5`/`claude-haiku-5-5` testado com dados sintéticos; indisponibilidade vira bloqueio explícito, sem trocar stack/modelo. | M | E0-03, E11-02 | IA | S2 |
| E3-03 | Criar execução assíncrona | Estruturar BullMQ em `apps/worker` para jobs de IA e imagem. | Jobs têm deduplicação, retries limitados, backoff, cancelamento e fila de falhas; resultado não duplica após crash. | M | E0-04, E0-06 | back | S2 |
| E3-04 | Persistir conversa e respostas | Modelar sessão, turno, resposta estruturada e retomada. | Sequência e versão preservadas; envio duplicado é idempotente; respostas pertencem à paciente e clínica corretas. | M | E3-01, E2-02, E1-06 | back | S2 |
| E3-05 | Orquestrar conversa e tools | Guiar roteiro adaptativo e ferramentas com validação zod. | Só tools permitidas são executadas; entradas/saídas validadas; sem acesso livre a SQL, rede ou outras pacientes. | G | E3-02, E3-04, E1-09 | IA | S2 |
| E3-06 | Aplicar guardrails e triagem | Usar Haiku para classificar e regras para bloquear conteúdo. | Diagnóstico, medicamento e orientação fora do escopo são bloqueados; desconfortos geram revisão humana; injeção de prompt não autoriza ação. | M | E3-05, E13-04 | IA | S2 |
| E3-07 | Construir interface conversacional | Implementar `paciente-anamnese`, progresso e respostas rápidas. | Texto livre, “não se aplica”, “prefiro não responder”, retomada e erro recuperável funcionam no celular. | G | E3-04, E0-07, E2-07 | front | S2 |
| E3-08 | Entregar turnos e conclusão | Conectar interface, job e estado de processamento. | Polling autenticado mostra resposta/timeout; sem duplicar turno; conclusão distingue dado ausente de resposta negativa. | M | E3-05, E3-06, E3-07 | back | S2 |
| E3-09 | Gerar resumo estruturado | Sintetizar relatos com Sonnet e referências às respostas. | Schema zod validado; incertezas e omissões explícitas; sem inventar alergias, medicamentos ou relação causal. | M | E3-08 | IA | S3 |
| E3-10 | Permitir validação profissional | Revisar e corrigir resumo sem alterar relato original. | Versão revisada registra autora/data; resumo da IA permanece pendente até validação; alterações são auditadas. | M | E3-09, E11-04 | back | S3 |
| E3-11 | Exibir anamnese na ficha | Mostrar resumo, respostas e pendências em `pro-paciente`. | Profissional autorizada consulta fontes e valida resumo; paciente/recepção não recebem notas internas indevidas. | M | E3-10, E2-05 | front | S3 |
| E3-12 | Controlar custo e falha da IA | Registrar tokens, cotas e fallback para coleta estruturada. | Limites por clínica, cache isolado/versionado e orçamento aplicados; provedor fora do ar permite coleta manual sem falsa resposta de IA. | M | E3-08, E12-03 | IA | S3 |

### E4 — Análise de pele (vision)

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E4-01 | Definir viabilidade e validação | Especificar limites, dataset autorizado e critérios por fototipo. | Especialista define métricas/limiares antes de avaliar; se imagem não sustenta oleosidade ou outro escore, atributo não é publicado. | M | E13-10, E7-04 | produto | S6 |
| E4-02 | Estruturar serviço vision | Criar FastAPI Python 3.12 e contrato interno de análise. | Serviço privado, autenticado, com timeout, limites e resposta versionada; API pública continua em Express `/v1`. | M | E0-04, E0-11, E4-01 | IA | S6 |
| E4-03 | Pré-processar fotografias | Corrigir orientação e avaliar luz, foco e enquadramento. | Formatos suportados e limites testados; EXIF removido; qualidade insuficiente pede nova foto sem atribuir escore. | G | E4-02, E7-03 | IA | A |
| E4-04 | Implementar estimativas visuais | Estimar manchas, textura, linhas e oleosidade quando validável. | Pipeline reproduzível retorna versão, qualidade e incerteza; nenhuma saída afirma diagnóstico, gravidade ou causa. | G | E4-03, E4-01 | IA | A |
| E4-05 | Validar desempenho e vieses | Avaliar amostra independente, fototipos e condições de captura. | Relatório compara métricas aos limiares de E4-01 por grupo; amostra insuficiente ou falha impede liberação do atributo. | G | E4-04, E11-02 | IA | A |
| E4-06 | Orquestrar job de análise | Acionar vision por worker com referências de objetos. | Consentimento rechecado ao executar; duplicata não gera análise dupla; temporários removidos; falhas e exclusões cancelam job. | M | E4-04, E1-09, E2-06, E7-03 | back | A |
| E4-07 | Persistir resultados versionados | Salvar qualidade, escores aceitos e versão do pipeline. | Resultado vincula foto/avaliação/clínica; reprocessamento cria versão, sem sobrescrever avaliação anterior. | M | E4-06, E4-05 | back | A |
| E4-08 | Implementar tela de análise | Converter `paciente-analise-pele` e mostrar revisão profissional. | Exibe processamento, falha, recaptura, limites e atributos validados; paciente só vê resultado liberado; pode continuar sem foto. | M | E4-07, E7-04, E5-08 | front | A |
| E4-09 | Integrar ficha e evolução | Exibir escores e condições de comparação à profissional. | Resultados incompatíveis por versão/luz são sinalizados; profissional revisa antes de incorporar ao plano; nenhuma alteração automática. | M | E4-08, E7-05 | front | A |
| E4-10 | Liberar e monitorar visão | Habilitar por clínica e acompanhar qualidade/custo. | E4-05 e E12-13 aprovadas; métricas por fototipo, drift e custo têm alertas; desligamento remove análise, preservando fotos consentidas. | M | E4-09, E12-13 | IA | A |

### E5 — Plano integrativo com IA e aprovação

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E5-01 | Curar protocolos iniciais | Selecionar procedimentos, home care e hábitos por escopo. | Especialista aprova fontes, contraindicações, limites, categoria profissional, versão e revisão; medicamentos excluídos. | G | E13-04, E3-01 | produto | S1 |
| E5-02 | Indexar base com pgvector | Ingerir protocolos aprovados com metadados e embeddings. | Busca filtra versão, aprovação, escopo e clínica quando aplicável; embeddings têm origem/licença e dimensão documentadas; sem prontuários no corpus compartilhado. | G | E5-01, E0-05, E11-02 | IA | S2 |
| E5-03 | Validar recuperação RAG | Testar cobertura, relevância e casos sem fonte adequada. | Conjunto curado referencia protocolos corretos; ausência de evidência produz abstenção; conteúdo recuperado não altera instruções de segurança. | M | E5-02 | IA | S2 |
| E5-04 | Modelar plano e versões | Definir itens, justificativa, fontes e estados de aprovação. | Schema distingue rascunho, em revisão, aprovado, publicado e substituído; grava autoria e referências à anamnese. | M | E3-04, E0-06 | back | S2 |
| E5-05 | Gerar plano com Sonnet | Combinar resumo validado, escopo e RAG via tool use. | Saída zod contém clínica, home care e hábitos; só fontes autorizadas; sem diagnóstico/medicamento; sem resumo validado não gera plano publicável. | G | E5-03, E5-04, E3-10, E3-06 | IA | S3 |
| E5-06 | Criar revisão por item | Implementar `pro-plano-ia` com aprovar, editar e remover. | Cada item remanescente precisa de revisão; justificativas/fontes visíveis; rascunho não é mostrado à paciente. | G | E5-04, E3-11, E0-07 | front | S3 |
| E5-07 | Aplicar aprovação no servidor | Exigir profissional habilitada e conferência final. | API rejeita paciente, recepção e owner sem habilitação; itens pendentes, versão desatualizada ou conteúdo vedado impedem aprovação. | M | E5-05, E5-06, E11-04 | back | S3 |
| E5-08 | Publicar versão aprovada | Entregar snapshot imutável com publicação idempotente. | Transação registra revisora, data, checklist e versão; concorrência não publica versão errada; paciente só consulta versão aprovada/publicada. | M | E5-07 | back | S3 |
| E5-09 | Implementar plano da paciente | Converter `paciente-plano` em leitura de conteúdo aprovado. | Procedimentos, manhã/noite, hábitos, responsável e reavaliação aparecem; estados sem plano e plano substituído são claros. | M | E5-08, E0-07 | front | S3 |
| E5-10 | Revisar e substituir plano | Permitir novo rascunho e manter histórico acessível. | Editar plano aprovado exige nova revisão/publicação; mudança na anamnese sinaliza reavaliação; paciente não vê rascunho novo. | M | E5-08, E5-09 | back | S4 |
| E5-11 | Validar qualidade dos planos | Julgar cenários de risco e adequação por categoria. | Especialista aprova conjunto de referência; nenhuma violação crítica; medir itens editados e motivo sem confundir edição estética com correção clínica. | M | E5-05, E5-07, E12-06 | IA | S4 |
| E5-12 | Manter ciclo dos protocolos | Revisar, desativar e reindexar base com rastreabilidade. | Revogação impede novas sugestões e sinaliza planos afetados à profissional; reprocessamento não republica plano automaticamente. | M | E5-11, E4-09 | IA | B |

### E6 — Agenda e sessões

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E6-01 | Modelar agenda e serviços | Criar serviços, duração, profissional, expediente e fuso da clínica. | Instantes persistidos de forma consistente; visualização respeita fuso da clínica, intervalos e dias não úteis. | M | E1-06, E0-06 | back | S2 |
| E6-02 | Agendar sem sobreposição | Criar, remarcar e cancelar com controle de concorrência. | Duas solicitações simultâneas não reservam o mesmo recurso/horário; alterações têm motivo, versão e histórico. | M | E6-01, E2-04 | back | S3 |
| E6-03 | Implementar agenda semanal | Converter `pro-agenda`, incluindo navegação por períodos. | Grade e alternativa móvel/lista mostram serviços e estados; recepção opera sem ler saúde; abre paciente/atendimento correto. | G | E6-02, E0-07 | front | S3 |
| E6-04 | Controlar estados da sessão | Confirmar, iniciar, concluir, cancelar e registrar falta. | Transições inválidas são negadas; reagendamento preserva histórico; paciente vê somente seus compromissos. | M | E6-02 | back | S3 |
| E6-05 | Importar agenda inicial | Importar arquivo tabular com prévia e mapeamento. | Datas/fuso validados; duplicatas e erros identificados; confirmação restrita à clínica; arquivos temporários eliminados. | M | E6-04, E2-04 | back | S4 |
| E6-06 | Registrar sessão e retorno | Salvar notas profissionais, intercorrências e próxima avaliação. | Nota tem autoria/versão; recepção não acessa conteúdo clínico; conclusão atualiza timeline sem duplicar evento. | M | E6-04, E5-08, E11-04 | back | S3 |
| E6-07 | Mostrar compromissos na PWA | Exibir consulta e instruções administrativas. | Paciente visualiza data, fuso, local e canal de contato; sem WhatsApp, consulta continua acessível na web. | M | E6-04, E5-09 | front | S4 |
| E6-08 | Expor ações ao WhatsApp | Criar disponibilidade e confirmação seguras para tools. | Horário só é reservado após confirmação explícita; mesma regra de conflito de E6-02; nenhuma tool acessa dados clínicos. | M | E6-04, E8-04 | back | A |
| E6-09 | Evoluir agenda de clínica | Gerenciar salas, bloqueios, recorrência e múltiplas profissionais. | Reservas recorrentes exibem conflitos por ocorrência; salas e profissionais não têm sobreposição; RBAC permanece válido. | G | E6-05, E12-11 | back | B |

### E7 — Evolução e fotos

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E7-01 | Modelar registros de evolução | Definir foto, ângulo, avaliação, relato e eventos de acompanhamento. | Histórico pertence a paciente/clínica; fotos são opcionais; registros sem análise de IA são válidos. | M | E1-06, E5-04 | back | S3 |
| E7-02 | Proteger storage no R2 | Configurar bucket privado, criptografia e políticas de objeto. | Nenhum objeto público; acesso mínimo por ambiente; chaves sem identificação pessoal; política de retenção/recuperação aprovada. | M | E0-10, E11-03 | infra | S3 |
| E7-03 | Implementar upload e acesso | Emitir URLs curtas e validar foto no servidor/worker. | URLs de até 5 minutos; MIME real, tamanho, decompression bomb e EXIF tratados; autorização/consentimento checados na emissão; objeto inválido é removido. | G | E7-01, E7-02, E2-02, E1-09 | back | S3 |
| E7-04 | Criar captura padronizada | Guiar frontal e laterais, luz e enquadramento na PWA. | Permissão de câmera apenas por ação; galeria e pular disponíveis; prévia e recaptura funcionam em iOS/Android; sem consentimento não há upload. | M | E7-03, E0-07 | front | S4 |
| E7-05 | Construir timeline e comparação | Implementar `paciente-evolucao` e seção fotográfica profissional. | Antes/depois privados com datas, ângulo e aviso de comparabilidade; sem foto usa relatos/sessões; clínica e paciente corretos. | G | E7-04, E6-06, E3-11 | front | S4 |
| E7-06 | Implementar hábitos e check-in | Persistir metas aprovadas e relato opcional por dia. | Marcação idempotente por paciente/data; metas vêm do plano vigente; sem julgamento ou promessa de resultado. | M | E5-09, E7-01 | back | S4 |
| E7-07 | Conectar check-in à PWA | Salvar hábitos, comentários e confirmação de envio. | Marcações persistem após reabrir; falha não informa sucesso; desconforto fica destacado para revisão profissional. | M | E7-06, E7-05 | front | S4 |
| E7-08 | Tratar ciclo de vida das fotos | Remover órfãos, derivados e temporários; impedir reprocessamento. | Exclusão/revogação aplicáveis cancelam jobs e apagam objetos/derivados conforme política; URLs expiram; restauração respeita tombstones. | M | E7-03, E2-06, E11-09 | back | S4 |
| E7-09 | Validar privacidade do comparativo | Rever acesso, exportação e divulgação de antes/depois. | Exportação autenticada/auditada; não há compartilhamento público automático; publicidade requer avaliação específica por conselho e consentimento separado. | P | E7-05, E11-08, E13-04 | produto | S4 |

### E8 — Assistente WhatsApp

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E8-01 | Preparar conta e templates Meta | Validar empresa, número, permissões e templates por finalidade. | Conta de teste funciona; templates submetidos; envio em produção bloqueado até aprovação Meta e revisão da clínica. | M | E2-01, E13-12 | produto | S6 |
| E8-02 | Vincular número à clínica | Configurar WhatsApp Cloud API e credenciais com privilégio mínimo. | Cada número mapeia clínica validada; tokens protegidos/rotacionáveis; configuração não permite roteamento arbitrário pelo payload. | M | E8-01, E0-10, E11-05 | back | A |
| E8-03 | Receber webhooks com segurança | Validar desafio, assinatura, eventos e mensagens recebidas. | Assinatura verificada sobre corpo original; persistência idempotente antes do ACK; duplicatas, reordenação e falhas são tratadas. | M | E8-02, E3-03 | back | A |
| E8-04 | Criar outbox e despacho | Enviar mensagens via worker com regras de canal. | Outbox transacional, limites/retries e deduplicação; opt-in e regras vigentes de janela/template rechecados no envio; status reconciliado. | G | E8-03, E1-09, E2-06 | back | A |
| E8-05 | Automatizar lembretes | Programar lembrete de consulta 24h antes. | Remarcação/cancelamento invalida job; fuso/horário da clínica respeitados; lembrete duplicado não é enviado. | M | E8-04, E6-04 | back | A |
| E8-06 | Automatizar check-in | Contatar três dias após sessão e registrar resposta. | Só paciente autorizada e sessão concluída; resposta associa plano/paciente corretos; desconforto abre pendência humana. | M | E8-04, E7-06, E6-06 | back | A |
| E8-07 | Controlar reengajamento | Selecionar pacientes sem retorno há 45 dias. | Profissional revisa público/texto; preferência de contato específica e template adequado validados; frequência limitada; sem inferir autorização promocional. | M | E8-04, E9-03 | back | A |
| E8-08 | Classificar e encaminhar | Usar Haiku para intenções e Sonnet em rascunhos internos. | Dúvidas clínicas, desconforto e alteração de plano vão à profissional; IA não publica recomendação clínica nem modifica plano/agenda sem confirmação. | G | E8-06, E3-06, E6-08 | IA | A |
| E8-09 | Implementar painel de conversas | Converter `pro-whatsapp` com filtros e fila de atendimento. | Mostra recebimento/entrega/falha, responsável e rascunhos internos distintos de mensagens enviadas; RBAC e mascaramento aplicados. | G | E8-08, E0-07 | front | A |
| E8-10 | Assumir conversa e pausar | Permitir resposta humana, opt-out e pausa da automação. | “Pare” ou equivalente suspende imediatamente novos envios; handoff impede respostas automáticas concorrentes; retomada exige ação autorizada. | M | E8-09, E2-06 | back | A |
| E8-11 | Configurar automações | Persistir horários, frequência, templates e preferências. | Clínica define dias/horários no seu fuso; paciente escolhe finalidades; prévia informa alcance sem expor saúde à recepção. | M | E8-10 | front | A |
| E8-12 | Homologar e liberar canal | Testar conta real controlada e rotina de contingência. | Aprovações Meta concluídas; E12-13 passa; entregas, opt-out e handoff comprovados; bloqueio da conta desliga envios e alerta operação. | M | E8-11, E8-05, E8-07, E12-13 | back | A |

### E9 — Painel e relatórios

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E9-01 | Implementar agregações mínimas | Calcular agenda do dia, pacientes ativas e pendências. | Definições de E13-08 aplicadas; totais conferem com dados-fonte e são isolados por clínica/permissão. | M | E6-04, E3-10, E5-08, E13-08 | back | S3 |
| E9-02 | Implementar painel profissional | Converter `pro-painel` com atalhos para agenda e revisão. | Estados reais substituem exemplos; pendências abrem paciente correta; receita fica indisponível até haver fonte válida. | M | E9-01, E0-07 | front | S4 |
| E9-03 | Identificar oportunidades de retorno | Listar sem retorno há 45 dias e revisões pendentes. | Regras determinísticas verificáveis; lista não dispara mensagem; prioridade clínica exige validação, sem diagnóstico ou causalidade inventada. | M | E9-01, E6-06 | back | S4 |
| E9-04 | Medir resultados do piloto | Consolidar tempo, aprovação de planos, retorno e check-in. | Denominadores, janelas, coortes e ausência de dado visíveis; exportação agregada atende E13-10 sem expor prontuários. | M | E9-02, E7-07, E13-08 | back | S4 |
| E9-05 | Consolidar receita e retenção | Derivar receita, MRR e churn de eventos financeiros. | Separa realizado de previsto e assinatura SaaS de receita da clínica; sem fonte financeira clínica não inventa “receita do mês”. | M | E10-07, E9-04 | back | A |
| E9-06 | Construir relatórios filtráveis | Criar relatórios de operação, coortes e resultados. | Filtros de período/profissional/fuso consistentes; owner vê gestão; exportação autorizada/auditada, com proteção a fórmulas em CSV. | G | E9-05, E11-08 | front | A |
| E9-07 | Gerar insights explicáveis | Produzir sugestões internas com referência às métricas. | Somente agregados necessários enviados; texto informa janela e evidência; sem aconselhamento clínico automático ou envio à paciente. | M | E9-06, E3-12 | IA | B |
| E9-08 | Otimizar consultas e cache | Indexar agregações e invalidar cache por clínica/período. | Métricas consistentes após cancelamento/exclusão; carga de E12-11 atendida sem vazamento entre clínicas. | M | E9-06, E12-11 | back | B |
| E9-09 | Validar leitura gerencial | Testar relatórios e ajustar hipóteses com profissionais. | Usuárias interpretam corretamente denominadores e limitações; acesso por papel e conciliação com fontes aprovados. | M | E9-06 | produto | B |

### E10 — Pagamentos e assinaturas

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E10-01 | Validar preços e regras comerciais | Rever Solo R$ 149, Pro R$ 349 e Clínica R$ 790 como hipóteses. | Limites, teste gratuito, cancelamento, descontos e regras de inadimplência aprovados; preço comunicado não promete recursos indisponíveis. | M | E13-11 | produto | S6 |
| E10-02 | Preparar Asaas | Configurar conta, sandbox, credenciais e modelo de cobrança. | Cadastro/contratação e pré-requisitos de produção validados; clientes vinculados à clínica; nenhuma credencial exposta no front. | M | E10-01, E11-02 | back | S6 |
| E10-03 | Modelar assinatura e benefícios | Persistir plano, assinatura, eventos, cotas e estados. | Máquina de estados inclui trial, ativa, atraso, cancelamento e suspensão; limites por plano aplicados no servidor; piloto tem benefício gratuito com término explícito. | M | E10-01, E1-06, E3-12 | back | S6 |
| E10-04 | Integrar meios de pagamento | Criar fluxo de Pix, boleto e cartão pelo Asaas. | Sandbox cobre criação/erro/expiração; UI não armazena PAN/CVV; valor e assinatura são definidos no servidor. | G | E10-02, E10-03 | back | A |
| E10-05 | Processar webhooks Asaas | Verificar autenticação do provedor e persistir eventos. | Payload validado, evento único, reordenação tolerada e estado reconciliado; chamada repetida não credita ou ativa duas vezes. | M | E10-04, E3-03 | back | A |
| E10-06 | Operar recorrência e mudanças | Implementar renovação, upgrade/downgrade e cancelamento. | Regra de vigência/prorrata explícita; cancelamento interrompe futuras cobranças; erro permite conciliação sem duplicidade. | G | E10-05 | back | A |
| E10-07 | Conciliar e tratar inadimplência | Comparar eventos, consultas ao Asaas, estornos e reembolsos. | Divergências entram em fila operacional; transações confirmadas conciliadas; atraso não apaga dados nem impede exercício de direitos. | M | E10-06 | back | A |
| E10-08 | Construir área de assinatura | Exibir plano, uso, faturas, cobrança e cancelamento ao owner. | Owner altera assinatura; recepção/paciente não acessam financeiro SaaS; falhas e próxima cobrança são claras. | M | E10-07, E0-07 | front | A |
| E10-09 | Ativar cobrança em produção | Homologar compra, renovação e cancelamento controlados. | E12-13 aprovada; três clínicas têm possibilidade de contratação; suporte e política comercial prontos; nenhuma cobrança sem aceite. | M | E10-08, E12-13, E13-11 | back | A |
| E10-10 | Medir economia por plano | Apurar margem, custos de IA, fotos e WhatsApp por clínica. | Limites revisados com uso real; MRR/churn excluem teste e intenção de compra; alertas de margem e gasto configurados. | M | E10-09, E9-05, E8-12, E4-10 | produto | B |

### E11 — Segurança, LGPD e auditoria

As tarefas deste épico operacionalizam os requisitos do projeto. Finalidades, retenção, hipóteses legais, escopo profissional e contratos precisam de validação especializada. Referências de controle: [LGPD, especialmente arts. 11, 18, 46 e 48](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm) e [orientação da ANPD para comunicação de incidentes](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis).

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E11-01 | Mapear dados e ameaças | Inventariar dados, fluxos, operadores e fronteiras de confiança. | Mapa cobre navegador, API, worker, vision, banco, Redis, R2 e terceiros; riscos têm responsável e controle associado. | M | E13-03 | produto | S0 |
| E11-02 | Validar fornecedores e transferências | Rever contratos, uso de dados, retenção e transferência internacional. | Clínica/controlador e Equilibra/operador definidos por fluxo; DPA, subprocessadores e mecanismo de transferência avaliados; sem uso para treino não autorizado. | M | E11-01 | produto | S1 |
| E11-03 | Definir retenção e criptografia | Classificar prazos e proteger banco, fotos, backups e transporte. | Matriz separa prontuário, consentimento, conversa, logs e backup; criptografia em repouso/trânsito e ciclo de chaves verificados; exceções de guarda justificadas. | M | E11-01, E13-04 | infra | S1 |
| E11-04 | Auditar acesso à saúde | Registrar leitura, alteração, exportação e decisão profissional. | Evento inclui ator, clínica, paciente, ação, finalidade, data e correlação; sem conteúdo de saúde no log; trilha restrita e protegida contra alteração indevida. | G | E1-06, E11-03 | back | S2 |
| E11-05 | Fortalecer bordas e segredos | Aplicar CORS/CSRF, cabeçalhos, limites e gestão de credenciais. | Testes negam origem indevida, abuso e sessão inválida; serviços internos não públicos; rotação documentada sem segredos em pino/Sentry/CI. | M | E0-10, E1-02 | infra | S2 |
| E11-06 | Elaborar RIPD e nomear DPO | Avaliar riscos residuais e publicar contato do encarregado. | RIPD aprovado com riscos/mitigações/responsáveis; encarregado e canal de titulares definidos; pendência crítica bloqueia piloto. | G | E11-01, E11-02, E11-03, E2-02 | produto | S3 |
| E11-07 | Receber pedidos do titular | Criar fluxo autenticado de acesso, correção e contestação. | Identidade verificada; prazo/responsável acompanhados; não entrega dado de terceiros; paciente pode contestar saída de IA com revisão humana. | M | E2-06, E11-04 | back | S3 |
| E11-08 | Exportar dados do titular | Gerar pacote de cadastro, respostas, planos, sessões e fotos autorizadas. | Job isolado, link curto e auditado; pacote íntegro e legível; sem notas/dados de terceiros; temporário expira e é removido. | M | E11-07, E7-03, E5-08, E6-06 | back | S4 |
| E11-09 | Executar exclusão e restrição | Implementar eliminação ou bloqueio conforme política validada. | Abrange banco, objetos, cache, filas e operadores; tombstones impedem ressurgimento em restore; retenções justificadas ficam restritas e são informadas ao titular. | G | E11-07, E11-03 | back | S3 |
| E11-10 | Preparar resposta a incidentes | Definir triagem, contenção, evidências e comunicação. | Exercício simulado define papéis e prazos vigentes; ANPD/titulares são considerados conforme risco; equipe sabe conter e acionar DPO. | M | E11-06, E12-03 | produto | S4 |
| E11-11 | Validar transparência e termos | Revisar aviso de privacidade, termos e informação sobre IA. | Textos versionados acessíveis na jornada; canal DPO visível; sem promessa de diagnóstico/resultado; ciência dos termos separada de consentimentos opcionais. | M | E11-06, E2-03, E13-04 | produto | S4 |
| E11-12 | Revisar segurança pré-piloto | Consolidar pentest, RLS, direitos e riscos residuais. | Nenhuma vulnerabilidade crítica/alta sem correção; evidências de recuperação e direitos aprovadas; responsáveis assinam liberação. | M | E12-10, E12-08, E0-13, E11-10, E11-11 | produto | S4 |
| E11-13 | Proteger operação em escala | Reavaliar acessos, fornecedores, chaves e retenção dos novos canais. | WhatsApp, Asaas e vision incluídos no inventário/RIPD; auditoria e solicitações alcançam novos dados; credenciais e acessos revisados. | M | E8-12, E10-09, E4-10, E1-11 | produto | A |
| E11-14 | Repetir auditoria e continuidade | Agendar revisão periódica, treinamento e teste de recuperação. | Calendário e responsáveis definidos; amostra de acessos e exclusões verificada; simulado fecha falhas encontradas. | M | E11-13, E0-16 | produto | B |
| E11-15 | Proteger PWA e telemetria | Proibir cache de saúde e vazamento em navegação/analytics. | Service worker guarda só shell público; saúde usa no-store; logout limpa estado local; URLs, replays, breadcrumbs e analytics não contêm respostas/fotos/tokens. | M | E1-08, E12-02, E2-03 | front | S2 |

### E12 — Observabilidade e qualidade (testes)

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E12-01 | Preparar infraestrutura de testes | Configurar Vitest, Playwright, banco de teste e testes Python. | Suites executam isoladas em CI, com fixtures sintéticas e comandos por workspace; não chamam provedores pagos por padrão. | M | E0-03, E0-04 | back | S1 |
| E12-02 | Instrumentar serviços | Integrar OpenTelemetry, Sentry e logs pino. | Correlação atravessa web/API/worker/vision; redaction e sampling testados; stack trace sem saúde, foto, token ou corpo de conversa. | G | E0-06, E3-03, E11-03 | infra | S2 |
| E12-03 | Definir SLOs e alertas | Medir disponibilidade, latência, filas, custos e backups. | Metas iniciais: API 99,5% mensal, p95 ≤500ms sem IA/upload, job de IA p95 ≤60s; alertas testados, owner/on-call e orçamento definidos. | M | E12-02, E0-12 | infra | S2 |
| E12-04 | Testar RBAC e isolamento | Cobrir RLS real, sessões e matriz de permissões. | Vitest com PostgreSQL verifica leitura/escrita entre clínicas/pacientes, pool reutilizado, workers, cache e acesso negado da recepção. | G | E1-09, E1-07, E12-01 | back | S2 |
| E12-05 | Testar contratos e consistência | Cobrir REST/OpenAPI, migrações, concorrência, outbox e jobs. | Contratos conformes; crash/retry não duplica turno/plano/sessão; migração em cópia sintética e concorrência da agenda passam. | G | E5-08, E6-06, E12-04 | back | S3 |
| E12-06 | Criar avaliação adversarial de IA | Versionar corpus sintético e rubrica especialista. | Mede fidelidade, escopo, omissões e abstenção; inclui prompt injection, medicamento, diagnóstico e pedido de publicação sem revisão; tolerância zero a violação crítica. | G | E3-09, E5-05, E12-01 | IA | S3 |
| E12-07 | Validar jornada ponta a ponta | Executar Playwright do convite ao acompanhamento. | Cadastro → consentimento → anamnese → revisão → plano publicado → sessão → evolução passa com/sem fotos; paciente nunca lê rascunho. | G | E7-07, E5-10, E6-07, E12-05 | front | S4 |
| E12-08 | Validar privacidade e direitos | Exercitar revogação, exportação, exclusão e restauração. | Jobs e URLs não burlam revogação; pacote é íntegro; exclusão cobre derivados; restore não reativa titular excluído; sem cache de saúde. | M | E11-08, E7-08, E0-13, E11-15 | back | S4 |
| E12-09 | Validar acessibilidade e PWA | Testar teclado, leitor de tela, contraste e aparelhos reais. | Jornadas principais atendem WCAG 2.2 AA; instalação iOS/Android, upload, retorno de sessão e rede instável testados; sem gravação offline de saúde. | M | E12-07, E11-15, E0-17 | front | S4 |
| E12-10 | Realizar pentest pré-piloto | Contratar/executar teste independente do fluxo e infraestrutura. | Cobre auth, IDOR/RLS, upload, IA e exposição; relatório com reprodução e reteste comprova correção de críticas/altas. | G | E12-07, E11-05, E1-10 | infra | S4 |
| E12-11 | Testar carga e capacidade | Simular expansão, jobs demorados e indisponibilidade externa. | Carga sintética de 50 clínicas, 250 profissionais e 100 acessos concorrentes; 1.000 jobs sem perda; SLOs atendidos ou gargalos bloqueiam expansão. | G | E13-12, E12-03, E12-05 | infra | S6 |
| E12-12 | Liberar versão do piloto | Consolidar testes, runbooks, suporte e rollback. | Todos os critérios S4 aprovados; nenhuma falha crítica/alta aberta; smoke de produção e desligamento de IA demonstrados; release identificável. | M | E11-12, E12-09, E5-11, E2-09, E9-04 | produto | S4 |
| E12-13 | Homologar integrações de escala | Testar contratos de vision, Meta e Asaas em ambientes controlados. | Testes Python/Vitest/Playwright cobrem qualidade baixa, webhook inválido/duplicado, opt-out, retry e cobrança duplicada; nenhum canal libera antes do aceite. | G | E4-09, E8-11, E10-08, E12-11 | back | A |
| E12-14 | Monitorar regressão e drift | Criar avaliações recorrentes e revisão de incidentes. | Mudança de modelo/prompt/protocolo exige avaliação; falhas de visão por grupo e custo por clínica monitorados; regressão bloqueia release. | M | E12-13, E4-10, E5-12 | IA | B |

### E13 — Descoberta, piloto e go-to-market

| ID | Título | Descrição curta | Critério de aceite | Est. | Dependências | Área | Alocação |
|---|---|---|---|---|---|---|---|
| E13-01 | Entrevistar ICP inicial | Realizar 15 entrevistas com autônomas e clínicas de 1–5 profissionais. | Roteiro, amostra e achados registrados sem saúde identificável; pelo menos três dores confirmadas por ≥9/15 entrevistadas. | G | — | produto | S0 |
| E13-02 | Pesquisar alternativas | Mapear concorrentes, processos manuais e disposição a pagar. | Matriz compara preço, escopo, adoção e diferenciais com fontes/data; hipóteses separadas de evidências. | M | — | produto | S0 |
| E13-03 | Fechar recorte e capacidade | Definir personas, jornadas, riscos, responsáveis e equipe disponível. | MVP/escala aprovados; capacidade confrontada com esforço deste backlog; plano de contratação/parcerias ou prazo revisado definido antes de comprometer entrega. | M | E13-01, E13-02 | produto | S0 |
| E13-04 | Validar escopo profissional | Revisar conselhos, protocolos e linguagem com especialistas. | Matriz por categoria aprovada; vedações, limites de atuação, elegibilidade e publicidade definidos; pendência bloqueia protocolo correspondente. | G | E13-03 | produto | S0 |
| E13-05 | Revisar protótipo navegável | Conferir as 10 telas, fluxos e estados ausentes. | Caminhos da paciente/profissional navegáveis; consentimento, aprovação e limites da IA explícitos; estados de erro/sem foto/sem plano especificados. | M | E13-03, E13-04 | produto | S1 |
| E13-06 | Testar protótipo | Observar cinco profissionais em tarefas representativas. | ≥4/5 dizem que usariam; problemas de entendimento e sucesso por tarefa registrados; falha no gate exige ajuste e novo teste antes do MVP. | M | E13-05, E0-09 | produto | S1 |
| E13-07 | Recrutar clínicas piloto | Selecionar cinco clínicas de Teresina e região. | Cinco clínicas confirmam responsáveis, disponibilidade e acordo de piloto gratuito; não usar dados reais antes da liberação S4. | M | E13-06, E11-02 | produto | S1 |
| E13-08 | Definir métricas e coleta | Especificar North Star, tempo, aprovação, retorno, check-in e NPS. | Paciente ativa = ao menos uma sessão concluída ou check-in em 30 dias; janelas, denominadores e eventos definidos; meta <10min de anamnese tratada como hipótese. | M | E13-03, E3-01 | produto | S2 |
| E13-09 | Preparar operação e treinamento | Criar onboarding assistido, materiais e canal de suporte. | Cinco clínicas têm agenda de ativação, responsáveis e escalonamento; política de coleta mínima, contingência manual e orientação de segurança treinadas. | M | E13-07, E2-09, E11-11 | produto | S4 |
| E13-10 | Executar piloto e avaliar | Ativar cinco clínicas e acompanhar uso nas semanas 11–12. | Cinco clínicas usam fluxo real autorizado; métricas/entrevistas e incidentes registrados; NPS coletado; retorno em 30 dias continua após semana 12. | G | E12-12, E13-09 | produto | S5 |
| E13-11 | Validar conversão e proposta | Oferecer continuidade paga e colher compromissos comerciais. | ≥3/5 confirmam contratação/preço/condições; sem cobrança automática; não atingiu meta, revisar proposta e repetir validação antes de expandir. | M | E13-10 | produto | S5 |
| E13-12 | Priorizar escala com evidência | Rever capacidade, unit economics e resultados do piloto. | Roadmap S6/A/B priorizado com responsáveis e orçamento; visão, WhatsApp e Asaas têm critérios de entrada; dependências externas acompanhadas. | M | E13-11, E9-04 | produto | S6 |
| E13-13 | Expandir aquisição regional | Estruturar demonstração, indicação, vendas e customer success. | Canal de aquisição medido; onboarding ≤15min e suporte sustentáveis; expansão condicionada à qualidade, margem e sinais de retenção. | G | E10-10, E9-09, E11-14 | produto | B |
| E13-14 | Validar receitas adjacentes | Investigar marketplace e treinamento de protocolos. | Demanda, margem, conflitos de interesse e regras profissionais avaliados; decisão de investir ou descartar registrada, sem assumir esses módulos no MVP. | M | E13-13 | produto | B |
| E13-15 | Operar suporte e corrigir piloto | Reservar capacidade para acompanhar falhas e adoção. | Triagem diária nas duas semanas; críticas interrompem uso afetado; correções passam CI/regressão; backlog revisto sem mascarar incidentes. | G | E13-09, E12-12 | back | S5 |
| E13-16 | Acompanhar retenção e churn | Fechar coortes e medir sustentabilidade após a conversão. | Retorno em 30 dias com janela madura; MRR crescente e churn mensal <5% avaliados com tamanho da amostra; sem declarar sucesso com duas semanas de dados. | M | E10-09, E13-10, E9-05 | produto | B |

## 3. Plano de sprints de duas semanas

A Sprint 0 já ocupa as semanas 1–2 de descoberta; não adiciona duas semanas antes do roadmap. A Sprint 5 encerra o piloto na semana 12. A Sprint 6 inicia a escala, e não concentra toda a fase de escala em dez dias. Infraestrutura e fundações de segurança avançam em paralelo à descoberta/prototipação; o desenvolvimento das jornadas MVP fica nas semanas 5–10.

| Sprint | Semanas | Objetivo | Tasks alocadas | Esforço (d-p) |
|---|---|---|---|---|
| Sprint 0 | 1–2 | Descoberta e preparação mínima | E0-01 a E0-03; E11-01; E13-01 a E13-04 | 16 |
| Sprint 1 | 3–4 | Protótipo validado e fundações | E0-04 a E0-09; E1-01 a E1-02, E1-05; E2-01; E3-01; E5-01; E11-02 a E11-03; E12-01; E13-05 a E13-07 | 31 |
| Sprint 2 | 5–6 | Onboarding, anamnese e RAG | E0-10 a E0-12, E0-17; E1-03 a E1-04, E1-06 a E1-09; E2-02 a E2-04, E2-07 a E2-08; E3-02 a E3-08; E5-02 a E5-04; E6-01; E11-04 a E11-05, E11-15; E12-02 a E12-04; E13-08 | 68,5 |
| Sprint 3 | 7–8 | Plano aprovado, agenda e upload | E0-14; E2-05 a E2-06; E3-09 a E3-12; E5-05 a E5-09; E6-02 a E6-04, E6-06; E7-01 a E7-03; E9-01; E11-06 a E11-07, E11-09; E12-05 a E12-06 | 57,5 |
| Sprint 4 | 9–10 | Evolução, privacidade e liberação | E0-13; E1-10; E2-09; E5-10 a E5-11; E6-05, E6-07; E7-04 a E7-09; E9-02 a E9-04; E11-08, E11-10 a E11-12; E12-07 a E12-10, E12-12; E13-09 | 45,5 |
| Sprint 5 | 11–12 | Operação e avaliação do piloto | E13-10 a E13-11, E13-15 | 9,5 |
| Sprint 6 | 13–14 | Preparação de visão, WhatsApp e cobrança | E4-01 a E4-02; E8-01; E10-01 a E10-03; E12-11; E13-12 | 14,5 |

### Capacidade e caminho crítico

| Sprint | Esforço técnico (d-p) | Esforço produto (d-p) | Pessoas técnicas mínimas | Pessoas produto mínimas |
|---|---|---|---|---|
| Sprint 0 | 3,5 | 12,5 | 1 | 2 |
| Sprint 1 | 18 | 13 | 3 | 2 |
| Sprint 2 | 66,5 | 2 | 10 | 1 |
| Sprint 3 | 53,5 | 4 | 8 | 1 |
| Sprint 4 | 36 | 9,5 | 6 | 2 |
| Sprint 5 | 4 | 5,5 | 1 | 1 |
| Sprint 6 | 8,5 | 6 | 2 | 1 |

O time mínimo do plano (um dev full-stack com IA, especialista e comercial/CS) é uma hipótese de equipe, não capacidade comprovada para este escopo. A tabela mostra o mínimo aritmético por sprint considerando **7 dias-pessoa produtivos por pessoa a cada 10 dias úteis**, com 30% para reuniões, interrupções e operação. Tarefas de produto também exigem disponibilidade de especialista, privacidade e CS. Paralelismo não elimina dependências e não torna automaticamente viável a agenda.

E13-03 deve resolver o descompasso de capacidade antes de assumir a data. Com um único dev, replanejar prazo ou financiar reforço; não suprimir RLS, consentimento, aprovação humana, testes críticos ou pentest para caber. Estimativas de espera por análise jurídica, aprovação Meta, ativação Asaas, credenciais dos modelos e recrutamento não estão no esforço: acompanhar desde as tasks de preparação e aplicar o bloqueio de liberação correspondente.

O caminho funcional principal é E1-06 → E2-02 → E3-08 → E3-10 → E5-05 → E5-08 → E7-07 → E12-07 → E12-12 → E13-10. Em paralelo, RAG/curadoria, agenda, infraestrutura e LGPD convergem na liberação S4. E12-10 e E11-12 impedem entrada insegura no piloto. A numeração do épico não impõe ordem de implementação.

| Marco | Critério de saída e decisão |
|---|---|
| S0 — Descoberta | 15 entrevistas; três dores em ≥60%; escopo e capacidade aprovados. Sem evidência, revisar hipótese antes de ampliar implementação. |
| S1 — Protótipo | Cinco testes; ≥4/5 dizem que usariam; dez telas navegáveis; fundações de ambiente, CI e identidade operantes. |
| S2 — Anamnese | Convite, consentimento e conversa funcionam em staging; RLS/RBAC reais testados; protocolos curados recuperáveis. |
| S3 — Plano e agenda | Resumo validado, plano revisado/publicado e agenda sem conflito; upload privado; guardrails e auditoria ativos. |
| S4 — Pronto para piloto | Fluxo completo com/sem foto, direitos do titular e restauração testados; pentest retestado; treinamento pronto; E12-12 aceita. |
| S5 — Piloto | Cinco clínicas em uso; pelo menos três compromissos de conversão; métricas e problemas documentados; continuidade aprovada ou hipótese revista. |
| S6 — Preparação da escala | Resultados priorizados, preços revistos, Asaas preparado, critérios de visão definidos, Meta iniciada e capacidade testada. Nenhum canal ainda não homologado é liberado. |
| Onda A — Liberação da escala | Vision validada por grupo/atributo; WhatsApp homologado com opt-out/handoff; cobrança real conciliada; inventário/RIPD atualizados. |
| Onda B — Crescimento sustentável | Infraestrutura dimensionada, retenção com coorte madura, margem acompanhada, MRR crescente e churn mensal <5% como meta, sem ocultar incerteza amostral. |

### Ondas posteriores à Sprint 6

| Onda | Ordem | Tasks alocadas | Esforço de referência (d-p) | Faixa (d-p) |
|---|---|---|---|---|
| A | Após S6; construir, homologar e liberar os módulos | E1-11; E4-03 a E4-10; E6-08; E8-02 a E8-12; E9-05 a E9-06; E10-04 a E10-09; E11-13; E12-13 | 71,5 | 51–92 |
| B | Após A; otimizar, manter e expandir | E0-15 a E0-16; E5-12; E6-09; E9-07 a E9-09; E10-10; E11-14; E12-14; E13-13 a E13-14, E13-16 | 29,5 | 21–38 |

As ondas são sequenciadas por dependência, sem data artificial. E12-13 recebe implementações de vision, WhatsApp e cobrança para homologação; somente depois E4-10, E8-12 e E10-09 liberam produção. Caso os fornecedores ou a validação visual atrasem, manter os módulos desligados e seguir com o núcleo já aprovado. A cada planejamento, decompor a onda em sprints de duas semanas limitadas à capacidade real e reavaliar os riscos.

## 4. Definition of Done

Uma task só está concluída quando seu critério de aceite e os itens aplicáveis abaixo têm evidência vinculada ao ID. “Não aplicável” precisa de justificativa; atividade iniciada, código sem revisão ou tela com mock não é conclusão.

| Dimensão | Evidência obrigatória |
|---|---|
| Produto | Comportamento aceito pelo responsável; linguagem pt-BR correta; limites da IA explícitos; nenhuma promessa de diagnóstico ou resultado; task de descoberta traz achados e decisão. |
| Implementação | Stack definida preservada; mudanças revisadas; schemas zod compartilhados e OpenAPI `/v1` atualizados; migração reproduzível quando houver dados novos. |
| Interface | Fluxos das telas de referência funcionam com dados reais autorizados; estados vazio, erro, carregamento, permissão e recuperação cobertos; responsividade e acessibilidade verificadas. |
| Autorização | Sessão, papel, vínculo clínico e acesso à paciente validados no servidor; `clinic_id` vem de contexto confiável; RLS, cache, objetos e jobs não permitem acesso cruzado. |
| LGPD | Finalidade/consentimento verificados quando aplicáveis, inclusive na execução de jobs; revogação, retenção, exportação e exclusão consideradas; sem dados reais em fixtures, logs, analytics ou protótipo público. |
| IA e RAG | Versões de modelo/prompt/protocolo rastreáveis; tools com allowlist e schema; saída validada; avaliação aplicável aprovada; abstenção/falha seguras; sem diagnóstico, medicamento ou atuação fora do escopo. |
| Aprovação humana | Plano da paciente deriva de snapshot aprovado por profissional habilitada; nenhuma API, job, tool, reprocessamento ou webhook contorna revisão; edição exige nova versão aprovada. |
| Fotos | Consentimento separado, bucket privado, criptografia, validação de arquivo e URLs curtas; temporários/derivados cobertos por exclusão; comparação privada, sem publicidade automática. |
| Confiabilidade | Idempotência, concorrência, timeout, retry limitado, cancelamento e fallback verificados conforme o fluxo; webhooks validados; segredos e dados mínimos nos payloads. |
| Testes | Testes proporcionais ao risco passam; Vitest cobre regras/contratos, Playwright os fluxos críticos e testes Python o serviço vision; integrações reais homologadas separadamente; nenhum teste depende de saúde real. |
| CI e segurança | Lint, typecheck, testes, build e scans aprovados no GitHub Actions; críticas/altas corrigidas e retestadas; risco residual aceito por responsável identificado. |
| Operação | Deploy identificável em staging, smoke test e estratégia de rollback/recuperação; métricas/alertas relevantes, pino/Sentry/OpenTelemetry sem saúde; acesso sensível auditado. |
| Liberação | Benefícios e módulos controlados por clínica; feature incompleta permanece desligada; runbook/suporte atualizados; aceites externos comprovados antes de enviar mensagens, analisar fotos ou cobrar. |
| Registro | ID rastreável à alteração, teste e aceite; dependências concluídas; estimativa e esforço real revistos; status do piloto/escala atualizado sem contar intenção comercial como faturamento. |

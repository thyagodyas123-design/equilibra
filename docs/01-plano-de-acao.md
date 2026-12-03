# Equilibra — Plano de Ação

> Startup de IA para **estética integrativa**. Nome provisório.
> Versão 0.1 · 2026-12-03

## 1. Problema
Clínicas e profissionais de estética integrativa (esteticistas, biomédicas, fisioterapeutas dermatofuncionais, nutricionistas e terapeutas) enfrentam:
- **Anamnese longa e em papel**: de 30 a 40 minutos por paciente, com dados que não são reaproveitados.
- **Protocolos genéricos**: o tratamento da pele fica desconectado de sono, alimentação, estresse e fatores hormonais.
- **Baixa recorrência**: a paciente faz uma ou duas sessões e some, sem acompanhamento entre elas.
- **Gestão manual**: agenda, lembretes e reengajamento feitos à mão no WhatsApp.
- **Evolução invisível**: fotos de antes e depois espalhadas pela galeria do celular.

## 2. Solução
Plataforma SaaS (B2B2C) com IA que funciona como "copiloto" do profissional:

| Módulo | O que faz |
|---|---|
| Anamnese inteligente | Questionário conversacional adaptativo (pele, sono, alimentação, estresse, hormônios, hábitos) com resumo automático para o profissional |
| Análise de pele por foto | Visão computacional que estima oleosidade, manchas, linhas e textura. Serve como **apoio** à avaliação, nunca como diagnóstico |
| Plano integrativo | A IA sugere protocolo (procedimentos + home care + hábitos); o profissional revisa e aprova |
| Evolução | Linha do tempo com fotos padronizadas, escores e comparativo de antes e depois |
| Assistente WhatsApp | Agendamento, lembretes, check-in de hábitos entre sessões e reengajamento de inativas |
| Painel da clínica | Agenda, pacientes, receita, retenção e insights da IA |

**Princípio:** a IA sugere e o profissional decide (human-in-the-loop).

## 3. Público-alvo
- **ICP inicial:** clínicas pequenas (1 a 5 profissionais) e profissionais autônomos de estética integrativa.
- **Piloto:** Teresina e região, aproveitando a rede da Fábrica de Gênios.
- **Usuário final:** paciente (B2C), que usa a anamnese, o plano e o check-in pelo app ou WhatsApp.

## 4. Modelo de negócio (hipóteses a validar)
| Plano | Preço/mês | Inclui |
|---|---|---|
| Solo | R$ 149 | 1 profissional, até 100 pacientes, anamnese + plano IA |
| Pro | R$ 349 | Inclui análise de foto, evolução e assistente WhatsApp |
| Clínica | R$ 790 | Até 5 profissionais, painel gerencial e relatórios |

Receitas adicionais: marketplace de home care (comissão) e treinamento de protocolos.

## 5. Diferenciais
1. Visão **integrativa**: a pele é tratada junto com estilo de vida, não isolada.
2. A IA reduz a anamnese de cerca de 35 para menos de 10 minutos.
3. Acompanhamento **entre sessões** pelo WhatsApp, com foco em retenção.
4. Feito em português, para a realidade de clínica pequena brasileira.

## 6. Regulatório e ética
- **LGPD:** dados de saúde são **sensíveis** (art. 11). Exigem consentimento explícito e granular, criptografia, registro de acesso, DPO e RIPD.
- **Imagens:** consentimento separado para uso de fotos. Armazenamento criptografado, sem uso em treino sem autorização.
- **Limites da IA:** sem diagnóstico e sem prescrição de medicamentos. Os textos sempre trazem "sugestão para avaliação profissional".
- **Conselhos profissionais:** respeitar o escopo de cada categoria (CRBM, COFFITO, CRN etc.) nos protocolos sugeridos.
- **Publicidade:** respeitar as regras de antes e depois de cada conselho.

## 7. Roadmap (12 semanas até o piloto)
| Fase | Semanas | Entregas | Critério de saída |
|---|---|---|---|
| 0. Descoberta | 1–2 | 15 entrevistas com profissionais, mapa de dores, pesquisa de concorrentes | 3 dores confirmadas por ≥60% |
| 1. Protótipo | 3–4 | Telas modelo navegáveis, teste com 5 profissionais | ≥4/5 dizem que usariam |
| 2. MVP | 5–10 | Anamnese IA, plano IA, agenda, evolução com fotos, painel | Fluxo completo de ponta a ponta funcionando |
| 3. Piloto | 11–12 | 5 clínicas usando de graça, com coleta de métricas | ≥3 convertem para pago |
| 4. Escala | 13+ | Análise de foto, WhatsApp, cobrança e expansão regional | MRR crescente, churn <5% |

## 8. Métricas (North Star = pacientes ativas em acompanhamento)
- Tempo médio de anamnese.
- % de planos da IA aprovados sem grandes edições.
- Retorno da paciente em até 30 dias.
- Adesão aos check-ins entre sessões.
- MRR, churn e NPS do profissional.

## 9. Riscos e mitigação
| Risco | Mitigação |
|---|---|
| Vazamento de dados de saúde | Criptografia, RLS por clínica, auditoria e pentest antes do piloto |
| IA sugerir algo inadequado | Profissional aprova sempre, guardrails, base de protocolos curada |
| Baixa adoção (profissional sem tempo) | Onboarding pronto em 15 minutos e importação da agenda |
| Custo de IA | Cache, modelos menores para tarefas simples, limite por plano |
| Concorrência (softwares de clínica) | Foco no nicho integrativo e na retenção, não só em agenda |

## 10. Time e custos iniciais
- **Time mínimo:** 1 dev full-stack com IA, 1 especialista em estética integrativa (consultoria de protocolos) e 1 pessoa comercial/CS.
- **Custo mensal do MVP (estimado):** infraestrutura em torno de R$ 300, APIs de IA em torno de R$ 500 no piloto, WhatsApp API por conversa.

## 11. Próximas etapas
1. ✅ Plano de ação (este documento)
2. ⏭️ Telas modelo (protótipo)
3. Arquitetura completa + backlog de tasks
4. Repositório GitHub com CI/CD
5. Deploy no GitHub Pages

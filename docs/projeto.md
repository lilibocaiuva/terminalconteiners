# projeto.md — estado do sistema e plano até a entrega

**G4 · Terminal Baía Norte · ENG037 (UFBA 2026.2) · Parte 2 (Sistema): Jorge e Lígia**
**Atualizado em:** 28/11/2026 (redesign publicado). Este arquivo é atualizado a cada etapa, junto com `docs/diario-de-prompts.md`.
**Entrega digital:** até 2 h antes da apresentação do grupo, **segunda-feira, 30/11/2026**. O horário exato ainda precisa ser confirmado.
**Links do formulário:**
- Sistema: https://lumeconsultoria.vercel.app
- Repositório: https://github.com/lilibocaiuva/terminalconteiners

---

## 1. Momento do sistema

| Item | Situação |
|---|---|
| Site publicado | ✅ No ar em lumeconsultoria.vercel.app (Vercel, conta do Jorge). Entrada pelo primeiro nome (J44). O endereço antigo `pcp-vlt.vercel.app` foi removido (J45). |
| Banco | ✅ Supabase do LifeOS, schema `pcp` (31 tabelas), separado de `public` (LifeOS) e `ceramica`. |
| Base carregada | ✅ 30 tabelas, 4.706 linhas, todas `origem = IMPORTACAO`. |
| Controles de 06/11 | ✅ Conferem por SQL e na tela: 459 linhas · 38.667,4 HH · R$ 9.107.934,43 · 112 pedidos. |
| Controles de 13/11 | ⏳ Ainda DIFERE (38.667,4 × 42.194,4 HH; R$ 9,11 mi × R$ 10,06 mi) até a semana de campo ser lançada. |
| Semana de campo (B1 a B10) | ⏳ Em 01/12, só 5 linhas lançadas pela tela (3 de mão de obra e 2 de produção, da Lígia). |
| Caderno (M1, M3, M4) | ✅ M1 com caminho crítico A23 → A26 → A35 → A36 (117 du), M3 com OEE de 30,8% e M4 por fase em 16/10. |
| 3D (R12) | ✅ Versão visual (chave `visual3D`, J45 e J46): vistas com voo, contêineres, anéis de progresso, cartões e Tour. `?3d=0` volta ao 3D anterior. |
| Cenários | ✅ S0, S1, S2, S3 e Lívia editáveis; S1, S3 e Lívia batem com o D12; S2 só sem o limite do canteiro (J29). |
| Testes | ✅ `node tests/calc.test.js` → "Tudo certo." |
| Tempo real | ✅ Lançamento de um integrante aparece na hora para os outros, com o aviso "Novo lançamento de <nome>" (Supabase Realtime). |
| Repositório | ✅ PRs #1 a #17 mesclados na `main` (25/11: nome de quem lança, tempo real, Semana de campo, Copiloto, 3D, docs). |
| Teste R1 a R12 | ✅ 12 de 12 conferem no site publicado (J20). Ressalva no R1: sem login, o banco recusa importação. |
| Copiloto | ✅ Gemini (gemini-2.5-flash, reserva gemini-2.5-flash-lite nos dois modos desde a J47); as 5 perguntas de teste conferem (J25). |

## 2. Decisões tomadas (e por quê)

| Data | Decisão | Quem decidiu | Motivo |
|---|---|---|---|
| 23/11 | Manter a stack da Lígia (HTML + JS puro, Chart.js, Three.js, supabase-js por CDN, sem build) | Grupo | Já atende R1 a R12; reescrever arriscaria o prazo. |
| 24/11 | Banco no mesmo projeto Supabase do LifeOS, schema `pcp` | Jorge | Limite de 2 projetos gratuitos; o schema separado não mistura os dados. |
| 24/11 | Uma tabela por CSV, com `origem`, `lancado_por`, `lancado_em` e `hash` | Jorge | "Banco limpo para o professor" e bloqueio de lançamento repetido. |
| 24/11 | Mesclar as 4 branches na ordem fixa, com teste antes de cada merge e merge commit (não squash) | Jorge | Branches empilhadas; o squash duplicaria commits. |
| 24/11 | Acesso sem login | Jorge | R1 a R12 não exigem login; fica mais fácil para a equipe e para o professor. |
| 24/11 | Sem login, apagar só linhas lançadas pela tela (`origem = 'TELA'`) | Jorge, entre as opções apresentadas | Ninguém consegue zerar a base importada antes da apresentação. |
| 24/11 | Endereço `lumeconsultoria.vercel.app` | Jorge | Marca da equipe. |
| 24/11 | Nunca rodar `supabase/schema.sql` de novo | Jorge e IA | Ele começa com `drop schema pcp cascade`; o aviso está no README. |

## 3. Pendências até a entrega

### Sistema (Jorge)
- [x] **Identificar quem lança** (25/11, PR `nome-lancamento`). Seletor "Seu nome" com os 6 integrantes, guardado no navegador e gravado em `lancado_por`. Sem nome, não salva. O banco só aceita, sem login, `origem = 'TELA'` com um desses nomes (`supabase/lancado-por.sql`). Efeito colateral: o botão "Carregar dados tratados do repositório" e a tela Importar CSV deixam de gravar sem login (a base já está carregada).
- [ ] Coordenar a digitação dos boletins B1 a B10 pela tela Lançamentos.
- [ ] Conferir 13/11 depois da digitação (42.194,4 HH e R$ 10.055.668,57) por SQL e na tela.
- [ ] Passar os testes R1 a R12 do enunciado no site publicado e anotar o que faltar.
- [ ] Ensaiar o boletim surpresa: lançar, ver o dashboard e o 3D mudarem, remover.
- [ ] Avisar a Lígia: PRs #1 a #9, Vercel na conta do Jorge, não rodar `schema.sql`.
- [x] README e CONTEXTO atualizados (25/11, PR `docs-atualizados`): sem login, sem mandar rodar `schema.sql`, mapa R1 a R12 novo e Copiloto descrito.

- [x] Ressalva do R1 resolvida pelo enunciado: o R1 é verificado pelos totais, que conferem (J21).
- [x] Copiloto no Gemini, com as 5 perguntas de teste respondidas e conferidas (J25). Recomendado: guardar a chave no secret `GEMINI_API_KEY` (hoje está em `ANTHROPIC_API_KEY`, e a função aceita os dois).
- [x] Dossiê e enunciado achados no Drive do professor (J21). B1 a B10 na tela Semana de campo e guia `docs/boletins-semana-de-campo.md` (J22).

### Equipe
- [ ] Digitar a semana de campo, com pelo menos 3 pessoas. Cuidados (diário, J3):
  - MUN-01, PTA-03 e PTA-04 entram sem atividade;
  - o L00362 é INDIRETO;
  - o realizado do PK0092 é 80,2.
- [ ] Parte 1: D1 a D12 e caderno manuscrito, com os números batendo com o sistema.
- [ ] Parte 3: diagnóstico e apresentação com os números de 13/11.
- [ ] Diários individuais: faltam os da Daniele e da Luma.
- [ ] Luma: mandar a base tratada em CSV ou Google Sheets, para fechar a comparação da J2.

## Onda 3 (26/11/2026): recursos atrás de chaves em config.js (RECURSOS)

| Item | Chave | Situação |
|---|---|---|
| Boletim por foto | `fotoBoletim` | ✅ PR `boletim-por-foto` (J37). B2: 54 de 56 campos certos; B9: 173 de 175 numa leitura e 125 de 175 em outra. Revisão obrigatória. |
| PWA do canteiro | `pwa` | ✅ PR `pwa-canteiro` (J38). Instala no celular; sem internet, guarda na fila "pendente de envio (n)" e envia ao voltar. Falta o teste em modo avião no celular. |
| Alertas automáticos | `sino` | ✅ PR `alertas-automaticos` (J39). Função boletim-diario (calc.js do site) + pg_cron às 7h dos dias úteis + sino no topo. E-mail só com RESEND_API_KEY e RESEND_TO. |
| Copiloto com ferramentas | `copilotoFerramentas`, `voz` | ✅ PR `copiloto-ferramentas` (J40). 6 ferramentas só de leitura com fonte; 8 de 8 perguntas conferem. Microfone a testar pelo Jorge. |
| Modo apresentação | `modoApresentacao` | ✅ PR `modo-apresentacao` (J41). Roteiro a–f dos 4 minutos + ensaio que lança e remove um boletim de teste (base volta igual). |

Atalho: `?recursos=0` desliga todos os recursos da onda 3 neste navegador; `?recursos=1` religa.
R1 a R12 conferem no site publicado com os recursos ligados e desligados (J42), e de novo depois do redesign profissional, PR #43 (J43).
### 3D rodada 1 (29/11/2026): chave `RECURSOS.visual3D`
Arquivo novo `js/modelo3d-visual.js` (o `modelo3d.js` e o `app.js` não mudaram). Itens, um commit cada (J45):
1. Câmera mostra o terreno inteiro; vistas Geral, Galpão, Pátio e Gates com voo suave; voo até a área clicada.
2. Sombras, céu em degradê, névoa leve, terreno de terra e via de acesso.
3. Alturas mudam com transição suave (controle de data, Ver a obra crescer, Hoje).
4. Pátio, gates e quadras: avanço = asfalto escuro crescendo da borda sul; previsto = linha branca; moldura na cor da situação.
5. Contêineres de 40 pés nas quadras (quantidade = capacidade desenhada × avanço real; ilustrativo).
6. Rótulos nas zonas principais, sem sobreposição; legenda e lista numa coluna fora da cena.
7. Botão Tour (~40 s) com frases de números lidos do sistema, terminando em Hoje.

Rodada 2 (J46), para leigos: legenda só de cores, anéis de progresso no lugar dos rótulos, três cartões no topo, prédios sólidos (altura 2,5×) com fantasma do previsto.

Desligar: `RECURSOS.visual3D = false` em config.js (precisa publicar) ou, na hora, abrir o site com `?3d=0` (só o 3D; `?3d=1` religa). `?recursos=0` também desliga, junto com os outros recursos.

### O que depende do Jorge depois da onda 3 (26/11/2026)
1. **Cota do Gemini (decisão de gasto):** a foto, o Copiloto e o relatório usam a mesma chave gratuita. Nos testes a cota acabou várias vezes (429). Escolher entre: (a) não testar IA no dia 29 e confiar no reserva `flash-lite`; (b) ativar o faturamento do Google AI Studio (alguns centavos por dia de uso).
2. Criar o secret `GEMINI_API_KEY` e apagar `ANTHROPIC_API_KEY` e "PCP IA" (pendência antiga).
3. Testar no celular: instalar o PWA ("Adicionar à tela inicial"), lançar em modo avião e ver subir ao voltar a internet.
4. Testar o microfone 🎤 no Copiloto (Chrome ou Edge, permitir o microfone).
5. Opcional: e-mail do boletim diário, com os secrets `RESEND_API_KEY` e `RESEND_TO` (conta grátis no resend.com).
6. Ensaiar o 🎬 uma vez antes do dia 30 (o ensaio não suja a base).
7. Pendências que continuam: digitar a semana de campo B1–B10 (≥ 3 pessoas), decidir como apresentar o S2, diários da Luma e da Daniele, e atualizar o diário no Drive (está na J11).
8. Se algo falhar ao vivo: abrir `lumeconsultoria.vercel.app/?recursos=0`. Para parar o boletim automático: `select cron.unschedule('pcp-boletim-diario');`.


## 4. Melhorias possíveis (para estudar)

| # | Melhoria | Valor para a nota | Esforço | Mexe no código da Lígia? |
|---|---|---|---|---|
| M1 ✅ | Campo "Seu nome" nos lançamentos, gravado em `lancado_por` | Alto: prova que ≥ 3 integrantes digitaram (R2/R3) | Pequeno | Sim (`store.js` e tela de lançamentos) |
| M2 ✅ | Checklist da semana de campo: linhas esperadas por boletim × lançadas e por quem | Alto: mostra ao professor que a quinzena fechou | Médio | Não (tela nova) |
| M3 ✅ | Previsão nivelada a 185 pessoas: com a semana lançada dá du 260 = 13/05/2027, igual ao D12 (J28) | Médio | — | Não (função nova) |
| M4 ✅ (falta o secret) | Copiloto de IA (o README diz "não implementado; se o enunciado exigir") | Depende do enunciado: conferir antes | Alto | Não (tela nova) |
| M5 ✅ | Identidade Lume Consultoria: nome, logo SVG e títulos (J33) | — | — | Só HTML |
| M6 📄 | Deploy automático: dois caminhos e mensagem para a Lígia em docs/deploy-automatico.md (J34) | Baixo para a nota | Depende da Lígia | Não |
| M7 ✅ | README e CONTEXTO em dia com o que mudou (sem login, banco já criado) | Médio: o professor lê o README | Pequeno | Não |
| M8 ✅ | Domínio antigo pcp-vlt.vercel.app removido pelo painel da Vercel (projeto lumeconsultoria → menu lateral → Domains → ⋯ → Disconnect Domain) em 29/11; responde 404 (J45) | — | — | Não |

**Ordem sugerida:** M1 → M7 → M2 → (conferir o enunciado) M4 → M3 → M5. M1 precisa estar no ar **antes** da equipe começar a digitar.

## 5. Como republicar
Mudança em `wwwroot/` → PR e merge na `main` → no terminal onde a Vercel está logada:
`npx.cmd vercel --prod --yes --build-env SUPABASE_URL=... --build-env SUPABASE_ANON_KEY=...` (só a chave `anon`). O domínio `lumeconsultoria.vercel.app` passa sozinho para a nova versão.

## 6. Histórico deste arquivo
- 25/11/2026: criado (J12), com o estado depois da carga da base e da troca de endereço.
- 25/11/2026: J13, nome de quem lança (M1 feita).
- 25/11/2026: J14, tempo real (Supabase Realtime).
- 25/11/2026: J15, tela Semana de campo (M2 feita, falta a divisão por boletim do dossiê).
- 25/11/2026: J16, Copiloto (Edge Function + painel). Falta o secret ANTHROPIC_API_KEY e as 5 perguntas de teste.
- 25/11/2026: J17, 3D com crítica atrasada em vermelho e equipamentos do dia.
- 25/11/2026: J18, README e CONTEXTO atualizados (M7 feita).
- 25/11/2026: J19, correção do clique nas zonas filhas do galpão (achada no teste final).
- 25/11/2026: J20, R1 a R12 no site publicado.
- 25/11/2026: J21 e J22, dossiê e enunciado achados, B1 a B10 e guia de digitação, restrição atualizada vale a última.
- 25/11/2026: J23, histograma de efetivo no dashboard (R8).
- 25/11/2026: J24, arrastar a vista no 3D (Anexo B).
- 25/11/2026: J25, Copiloto no Gemini e 5 perguntas de teste.
- 25/11/2026: J26, 3D para leigos unificado com o modelo do Felipe Motta.
- 26/11/2026: J27, "Em resumo" em todas as telas e 3D sem textos fixos.
- 26/11/2026: J28, previsão nivelada (S0 = du 260) e semana de campo transcrita nos testes.
- 26/11/2026: J36, fechamento da onda 2: R1 a R12 conferem, relatório de 13/11 em docs/, projeto da Vercel renomeado para lumeconsultoria; falta remover o domínio antigo no painel.
- 26/11/2026: J35, relatório: IA de 30–70 s para 10–16 s e citações corrigidas (Edge Function v8).
- 26/11/2026: J34, domínio antigo removido, deploy automático documentado, secrets do Gemini com o Jorge.
- 26/11/2026: J32 e J33, testes automáticos no GitHub e marca Lume Consultoria.
- 26/11/2026: J31, auditoria (gatilho em 31 tabelas) e tela Histórico.
- 26/11/2026: J30, relatório gerencial (botão no Dashboard, 8 achados, texto da IA com fontes).
- 26/11/2026: J29, tela Cenários (S1, S3 e Lívia batem com o D12; S2 só bate sem o limite de 185 pessoas).
- 26/11/2026: J37, onda 3 item 1 (boletim por foto).
- 26/11/2026: J38, onda 3 item 2 (PWA do canteiro).
- 26/11/2026: J39, onda 3 item 3 (alertas automáticos).
- 26/11/2026: J40, onda 3 item 4 (Copiloto com ferramentas e microfone).
- 26/11/2026: J41, onda 3 item 5 (modo apresentação).
- 26/11/2026: J42, fechamento da onda 3 (R1 a R12 ligado e desligado; o que depende do Jorge).
- 28/11/2026: J43, redesign profissional publicado (PR #43) e R1 a R12 de novo.
- 29/11/2026: J44, entrada por nome de usuário, botão do menu corrigido e nome Lume Consultoria.
- 29/11/2026: J45, 3D rodada 1 (chave visual3D) e domínio antigo removido (M8 feita).
- 29/11/2026: J46, 3D rodada 2 (menos texto, mais imagem).
- 02/12/2026: J51, Curva S legível (faixa de valores e escala até a data de status).
- 02/12/2026: J50, visual da Cerâmica em todas as telas (chave `visualCeramica`) e ações sugeridas (chave `copilotoAcoes`).
- 01/12/2026: J49, onda 4 (cenários para leigos no padrão visual da Cerâmica, chance de prazo, Cronograma, quadro de restrições, relatório da semana).
- 01/12/2026: J48, gráficos e cards interativos (chave `interativo`) e seção "Como eu usei a IA" no diário.
- 01/12/2026: J47, diário do Jorge em .md no Drive, reserva do Copiloto no modo resumo e retrato do sistema atualizado.

# PCP · Terminal Baía Norte (Grupo 4 · ENG037)

[![Testes](https://github.com/lilibocaiuva/terminalconteiners/actions/workflows/testes.yml/badge.svg)](https://github.com/lilibocaiuva/terminalconteiners/actions/workflows/testes.yml)

**👉 Abra o sistema: https://lumeconsultoria.vercel.app** (entre com "Entrar só para consultar")

Sistema web de planejamento e controle (PCP) da obra do Terminal Baía Norte, feito pela **Lume Consultoria** (Grupo 4).
Ele lê os apontamentos do canteiro e mostra prazo, custo, PPC, produtividade, compras e equipamentos, com alertas e a obra em 3D.
Um Copiloto de IA responde perguntas sobre esses números, sempre citando de onde veio cada um.

| Curva S (valor agregado) | Obra em 3D |
|---|---|
| ![Visão geral com a Curva S](docs/img/curva-s.jpg) | ![Obra em 3D com o semáforo de cores](docs/img/obra-3d.jpg) |
| **Copiloto** | **Lançamentos (apontamentos do canteiro)** |
| ![Copiloto respondendo o término previsto](docs/img/copiloto.jpg) | ![Tela de apontamentos](docs/img/lancamentos.jpg) |

## Modo público (para visitantes)
- **Modo demonstração ligado:** as telas de lançamento funcionam, mas o que o visitante lança fica só na aba do navegador e some ao fechar. Nada vai para o banco. Uma faixa no canto avisa: "Modo demonstração: os lançamentos não são salvos." Chave `MODO_DEMO` em `wwwroot/config.js` (`js/demo.js`).
- **Dados reais, só leitura:** gráficos, 3D e Auditoria leem o banco de verdade.
- **Copiloto com trava:** até 5 perguntas novas por dia por pessoa e 100 por dia no total; perguntas de até 500 caracteres e respostas curtas. As perguntas de exemplo têm resposta salva (geradas com os dados reais de 13/11/2026) e funcionam sem a IA, mesmo depois do limite.
- **Banco:** `supabase/migrations/20261205_modo_publico.sql` tira do visitante sem login o direito de gravar (fica só a leitura) e cria o contador do Copiloto (`pcp.copiloto_uso`, guarda só o hash do IP).

## Equipe (Grupo 4 · ENG037 Planejamento e Controle da Produção · UFBA · prof. Lucas Magalhães)
- Caíque S. Barreto
- Daniele S. C. de Andrade
- Jorge L. S. Santos Jr.
- Ligia V. Bocaiuva (primeira versão do sistema)
- Livia S. de Carvalho
- Luma B. F. da Silva

Layout e tema vêm do VLTManager.

## Stack
- **Site sem build:** HTML, CSS e JavaScript puro em `wwwroot/`, publicado na **Vercel**. O único passo de build é `scripts/gerar-env.js`, que grava a URL e a chave pública (`anon`) do Supabase em `wwwroot/env.js` na hora da publicação.
- **Gráficos:** Chart.js 4. **3D:** Three.js r128. **Banco:** supabase-js 2 (todos por CDN).
- **Banco na nuvem:** Supabase (PostgreSQL), schema `pcp`, uma tabela por CSV do dossiê, RLS ligado, auditoria por gatilho e tempo real.
- **IA:** Edge Functions do Supabase (Deno): `copiloto` (perguntas), `ler-boletim` (boletim por foto) e `boletim-diario`. Usam o **Gemini** (`gemini-2.5-flash`); a chave fica só nos secrets do Supabase, nunca no site nem no Git.
- **Testes:** `node tests/calc.test.js`, rodando no GitHub Actions a cada PR.

## 📁 Arquivos do Projeto

Todos os arquivos, documentos e materiais estão disponíveis na pasta do Google Drive:

👉 [Acessar pasta no Google Drive](https://drive.google.com/drive/folders/1Nu_YNaDv_O-lea4BgNU-f8u0mGmBJg1M)

> O banco já existe e já está carregado (schema `pcp` do Supabase, 31 tabelas, RLS ligado). **Nunca rode `supabase/schema.sql`:** ele começa com `drop schema if exists pcp cascade` e apaga tudo o que a equipe lançou. Ele fica no repositório só como registro de como o banco foi criado.

## Como funciona por dentro
- **Banco:** schema `pcp` dentro do projeto Supabase do Jorge. O mesmo projeto guarda `public` (LifeOS) e `ceramica` (ENGN62), e nada se mistura. É uma tabela por CSV (`15_rdo_mao_de_obra` → `pcp.rdo_mao_de_obra`), com as colunas do dicionário e mais quatro colunas de controle:
  - `origem`: IMPORTACAO ou TELA;
  - `lancado_por` e `lancado_em`;
  - `hash`: impede lançar a mesma linha duas vezes.
- **Lançar de verdade (equipe):** com `MODO_DEMO: false`, escolha **Seu nome** no topo da tela Lançamentos (Caíque, Daniele, Jorge, Lígia, Lívia ou Luma); o nome vai para `lancado_por`. Depois da migração do modo público, gravar exige login (`login.html`) ou desfazer o item 1 da migração.
- **Tempo real:** o que um integrante lança aparece na hora para os outros, com o aviso "Novo lançamento de <nome>" (Supabase Realtime).
- **Sem as chaves do Supabase:** o site lê `dados/*.csv` e guarda os lançamentos só no navegador.

## Requisitos do enunciado (R1 a R12) → onde estão no sistema
| Req. | Onde |
|---|---|
| R1 importar | Importar CSV (trata na entrada e baixa o relatório de qualidade). A base tratada já está no banco: 4.706 linhas, com os controles de 06/11 conferidos no Dashboard e na Semana de campo. Sem login, o banco não aceita linhas `IMPORTACAO` (ver "Cuidados"). |
| R2 nuvem | Supabase, schema `pcp`. O que um integrante lança aparece para os outros na hora (tempo real), com o nome de quem lançou |
| R3 lançamentos | Lançamentos: RDO do dia (equipe já preenchida) e telas para equipamentos, pedidos, estoque, custos, plano semanal, restrições, FVS e ocorrências, com validação. Gravam `origem = TELA` e `lancado_por` = Seu nome. A tela **Semana de campo** mostra o que já foi lançado e por quem |
| R4 avanço | Avanço e RUP: por fase e por atividade, previsto × real |
| R5 valor agregado | Dashboard: VP, VA, CR, IDP, IDC, EAC e curva S, com filtro de data |
| R6 PPC | PPC e restrições: semanal, acumulado e Pareto das causas padronizadas |
| R7 RUP | Avanço e RUP: 5 piores, 5 melhores e por encarregado |
| R8 efetivo | Efetivo: real × previsto, absenteísmo, hora extra e limite de 185 pessoas |
| R9 suprimentos | Suprimentos: abertos, atrasados por fornecedor, OTD e **data-limite de pedido** com alerta |
| R10 equipamentos | Equipamentos e OEE: por tipo e por unidade (disponibilidade, utilização, MTBF, MTTR); OEE dos postos |
| R11 dashboard | Dashboard de uma tela com filtro de data, alertas e conferência com os números de controle e com o caderno |
| R12 3D | **Modelo 3D da obra** (Three.js): frase-resumo em português simples, barra geral (pronto × deveria), painel lateral com uma barra por área que enche e fica verde, semáforo de cores na cena e nas barras (verde pronta, azul no ritmo, amarelo atrasada, vermelho segurando a entrega, cinza não começou), etiquetas sobre cada área, contorno do previsto, máquinas do dia (tabela 17), controle de data com "Hoje" e "Ver a obra crescer", clique mostra as atividades; girar, aproximar e arrastar (Anexo B) |
| Caderno | Dashboard > "Conferência com o caderno": M1 (sub-rede, A23 → A26 → A35 → A36 em 117 du), M3 (OEE do PT03 em 29/09, turno 1 = 30,8%) e M4 (valor agregado por fase em 16/10) |
| Extra | **Copiloto** (botão no canto da tela): responde perguntas usando só os cálculos do sistema na data escolhida e cita a fonte |

## Telas
| Tela | O que mostra |
|---|---|
| Dashboard | VP, VA, CR, IDP, IDC, EAC, término previsto e multa, PPC, curva S, alertas, conferência com os números de controle e com o caderno |
| Avanço e RUP | avanço por fase e por atividade (previsto × real), RUP real × orçada por atividade e por encarregado |
| PPC e restrições | PPC semanal e acumulado × meta, Pareto das causas, PPC por encarregado, restrições do lookahead |
| Efetivo | histograma diário × previsto × limite de 185, absenteísmo por função, hora extra |
| Suprimentos | pedidos em aberto e atrasados, OTD por fornecedor, data-limite de pedido com alerta, fretes expressos sem necessidade |
| Equipamentos e OEE | equipamentos de obra por tipo e por unidade; OEE real × previsto, MTBF e MTTR dos postos |
| Qualidade e segurança | FVS, taxa de reprovação, ocorrências |
| Modelo 3D | a obra em 3D para quem não é da área: frase-resumo, painel de barras por área (ideia do modelo do Felipe Motta), semáforo de cores, etiquetas, máquinas do dia e animação semana a semana |
| Semana de campo | controles de 06/11 e 13/11 (verdes quando batem), integrantes que lançaram (meta: 3), linhas lançadas por tipo e por quem, cuidados de digitação |
| Lançamentos | Seu nome, RDO do dia e as demais telas de lançamento |
| Importar CSV | trata na entrada (duplicatas, erros de digitação, DIVERSOS, textos) e baixa o relatório |
| Copiloto | painel lateral; 5 perguntas prontas; resposta com "Fonte: tabela, filtro" |

## Semana de campo (09 a 13/11/2026)
Os boletins B1 a B10 vêm no dossiê impresso e são digitados pela tela **Lançamentos**, por pelo menos 3 integrantes, cada um com o seu nome escolhido. A tela **Semana de campo** acompanha o progresso. Os controles de 13/11 ficam verdes quando batem: **42.194,4 HH** e **R$ 10.055.668,57** de custo direto. Cuidados (diário, J3):
- MUN-01, PTA-03 e PTA-04 entram sem atividade;
- o L00362 é INDIRETO;
- o realizado do PK0092 é 80,2.

Para o boletim surpresa: use o RDO do dia, que já traz a equipe prevista; ajuste presença, horas e quantidade.

## Copiloto (IA)
- **Como funciona:** o botão **Copiloto** abre um painel lateral. O site monta um resumo dos cálculos (`calc.js`) na data escolhida no topo, em blocos `[tabela; filtro]`: término, valor agregado geral e por fase, PPC por semana, fornecedores, OEE, RUP, efetivo e equipamentos. Esse resumo e a pergunta vão para a Edge Function `copiloto` do Supabase (`supabase/functions/copiloto/index.ts`).
- **O que a função faz:** chama a API do **Gemini** (modelo `gemini-2.5-flash`, que pode ser trocado pelo secret `GEMINI_MODEL`) com uma instrução fixa: responder só com o resumo e terminar com `Fonte: tabela, filtro`. O grupo escolheu o Gemini por custo; o código ainda aceita uma chave da Anthropic (`sk-ant-...`), e aí usa o Claude.
- **Chave:** fica no secret `GEMINI_API_KEY` do Supabase (Edge Functions > Secrets); a função também lê `ANTHROPIC_API_KEY`. Nunca vai para o repositório nem para o site.
- **Limite:** 10 perguntas por minuto e, no modo público, 5 perguntas novas por dia por pessoa (hash do IP) e 100 por dia no total, contadas em `pcp.copiloto_uso`. Respostas de até 600 tokens. As perguntas de exemplo respondem com texto salvo, sem chamar a IA (`js/copiloto-exemplos.js`).

## Publicar uma nova versão
1. Mudança numa branch → PR → `node tests/calc.test.js` tem de dar "Tudo certo." → merge na `main`.
2. No terminal onde a Vercel está logada:
   `npx vercel --prod --build-env SUPABASE_URL=... --build-env SUPABASE_ANON_KEY=...`
   (no Windows, `npx.cmd`). Só a chave `anon`; a `service_role` nunca entra no site nem no Git.
3. O endereço `lumeconsultoria.vercel.app` passa sozinho para a nova versão.

Mudanças no banco ficam em `supabase/*.sql` e foram aplicadas como migrações, sem criar nem apagar tabelas:
- `acesso-livre.sql`;
- `lancado-por.sql`;
- `realtime.sql`.

**Teste local:** sirva a pasta `wwwroot/` com qualquer servidor estático (ex.: `python -m http.server 8000` dentro de `wwwroot`) e abra `http://localhost:8000`. Com o `env.js` vazio, o site abre em modo demonstração.

## Dados e tratamento
`dados/` tem os 30 CSV tratados. `python3 scripts/tratar_dados.py "<planilha .xlsx>"` regenera tudo: os CSV, `dados/_log_tratamento.csv` e `docs/qualidade-dos-dados.md`. Na data de corte (06/11), o resultado é 459 linhas de mão de obra, 38.667,4 HH, custo direto de R$ 9.107.934,43 e 112 pedidos, **todos iguais aos números de controle**.

## Testes
Rodam sozinhos no GitHub Actions em todo PR e em todo push na `main` (`.github/workflows/testes.yml`; selo no topo deste README).
`node tests/calc.test.js` confere o motor de cálculo (`wwwroot/js/calc.js`):
- contra os números de controle de 06/11;
- contra o D12 do grupo: linha de base no du 233, VP de R$ 14,75 mi em 13/11, BAC de R$ 41.225.587,86;
- contra o caderno: M1 (A23 → A26 → A35 → A36 em 117 du), M3 (OEE de 30,8%) e M4 (as 7 fases em 16/10).

## Cuidados
- **Importação sem login:** desde 25/11 o banco só aceita, sem login, linhas digitadas pela tela com o nome de um integrante. A tela Importar CSV e o botão "Carregar dados tratados do repositório" funcionam no modo demonstração e para quem entra com login; para visitante, o banco recusa. A base já está carregada.
- **Previsão de término:** com os dados até 13/11 (sem a semana de campo) dá 10/05/2027, 14 du além do contrato. O D12 do grupo, que usa a semana de campo e nivelamento, dá 13/05/2027 (du 260). O nivelamento de efetivo não está no sistema.
- **Bibliotecas por CDN:** Three.js, Chart.js e supabase-js vêm de CDN; o 3D, os gráficos e o banco precisam de internet.
- **Diários de prompts:** `docs/diario-de-prompts.md` (grupo e Jorge) e `docs/diario-de-prompts-sistema.md` (Lígia). O estado do sistema e as pendências ficam em `docs/projeto.md`.

# PCP · Terminal Baía Norte (Grupo 4 · ENG037)

**Sistema publicado:** https://lumeconsultoria.vercel.app (acesso livre, sem login; quem tem usuário no Supabase pode entrar por login.html) · **Repositório:** https://github.com/lilibocaiuva/terminalconteiners

> O banco já está criado no schema `pcp` (31 tabelas, RLS ligado; acesso sem login liberado por `supabase/acesso-livre.sql`). **Não rode `supabase/schema.sql` de novo:** ele começa com `drop schema if exists pcp cascade` e apaga tudo o que a equipe lançou.

Sistema web de acompanhamento de PCP da obra: importa os CSV, trata os dados, calcula os indicadores, controla efetivo, suprimentos e equipamentos com alertas, e mostra a obra evoluindo em 3D. Layout, tema e login herdados do VLTManager.

- **Sem build:** tudo em `wwwroot/` (HTML, CSS e JS puro). Gráficos com Chart.js, 3D com Three.js, banco e login com Supabase (carregados por CDN).
- **Banco:** schema `pcp` dentro do projeto Supabase do Jorge (o mesmo projeto guarda `public` = LifeOS e `ceramica` = ENGN62; nada se mistura). Uma tabela por CSV do dossiê (`pcp.rdo_mao_de_obra`, `pcp.custos_apropriados`...), com as colunas do dicionário e quatro colunas de controle: `origem` (IMPORTACAO ou TELA), `lancado_por`, `lancado_em` e `hash` (bloqueia a mesma linha duas vezes).
- **Dois modos:** com Supabase configurado, grava no banco na nuvem e exige login; sem ele, abre em **modo demonstração** (lê `dados/*.csv` e guarda os lançamentos novos só no navegador).

## Colocar no ar (Vercel, Netlify ou GitHub Pages)
1. **Supabase (projeto existente, não criar outro):** rode `supabase/schema.sql` (cria o schema `pcp` e as 30 tabelas), depois `supabase/comentarios.sql` (dicionário nas tabelas) e `supabase/rls.sql` (só usuários logados leem e lançam). Em **Project Settings > Data API > Exposed schemas**, acrescente `pcp`. Crie um usuário (e-mail e senha) para cada integrante em Authentication > Users.
2. **Variáveis de ambiente na plataforma** (nenhuma chave vai para o Git): `SUPABASE_URL` e `SUPABASE_ANON_KEY` (Settings > API). O comando de build `node scripts/gerar-env.js` grava `wwwroot/env.js`; o `vercel.json` já aponta o build e a pasta `wwwroot`. Na Netlify: build `node scripts/gerar-env.js`, publish `wwwroot`.
3. **Primeiro acesso:** entre, vá em **Importar CSV** e clique em **Carregar dados tratados do repositório** (grava os 30 arquivos de `dados/`; linhas repetidas são ignoradas).
4. **Teste local:** `cd wwwroot && python3 -m http.server 8000` e abra `http://localhost:8000/login.html` (modo demonstração).

## Requisitos do enunciado (R1 a R12) → onde estão no sistema
| Req. | Tela |
|---|---|
| R1 importar | Importar CSV (trata na entrada) e "Carregar dados tratados do repositório"; conferência no Dashboard |
| R2 nuvem | Supabase, schema `pcp`, com login; o que um integrante lança aparece para os outros |
| R3 lançamentos | Lançamentos: RDO do dia, equipamentos, pedidos, estoque, custos, plano semanal, restrições, FVS, ocorrências (gravam `origem = TELA` e `lancado_por`) |
| R4 avanço | Avanço e RUP (por fase e por atividade) |
| R5 valor agregado | Dashboard (VP, VA, CR, IDP, IDC, EAC, curva S) com filtro de data |
| R6 PPC | PPC e restrições (semanal, acumulado, Pareto das causas padronizadas) |
| R7 RUP | Avanço e RUP: 5 piores, 5 melhores e por encarregado |
| R8 efetivo | Efetivo: real × previsto, absenteísmo |
| R9 suprimentos | Suprimentos: abertos, atrasados por fornecedor, data-limite de pedido |
| R10 equipamentos | Equipamentos e OEE: por tipo e por unidade |
| R11 dashboard | Dashboard de uma tela com filtro de data |
| R12 3D | Modelo 3D (Three.js): zonas da tabela 13, cor pelo avanço, controle de data, clique mostra as atividades |
| Caderno | Dashboard > "Conferência com o caderno": M1 (sub-rede), M3 (OEE do turno), M4 (VA por fase em 16/10) |

## Telas
| Tela | O que mostra |
|---|---|
| Dashboard | VP, VA, CR, IDP, IDC, EAC, término previsto e multa, PPC, curva S, alertas, conferência com os números de controle |
| Avanço e RUP | avanço por fase e por atividade (previsto × real), RUP real × orçada por atividade e por encarregado |
| PPC e restrições | PPC semanal e acumulado × meta, Pareto das causas, PPC por encarregado, restrições do lookahead |
| Efetivo | histograma diário × previsto × limite de 185, absenteísmo por função, hora extra |
| Suprimentos | pedidos em aberto e atrasados, OTD por fornecedor, **data-limite de pedido** com alerta, fretes expressos sem necessidade |
| Equipamentos e OEE | disponibilidade, utilização, MTBF, MTTR e preventiva dos equipamentos de obra; OEE real × previsto, MTBF e MTTR dos postos |
| Qualidade e segurança | FVS, taxa de reprovação, ocorrências |
| Modelo 3D | zonas da tabela 13 com altura e cor pelo avanço; controle de data semana a semana; contorno = previsto |
| Lançamentos | **RDO do dia** (equipe já preenchida) e telas para equipamentos, pedidos, estoque, custos, plano semanal, restrições, FVS e ocorrências, com validação |
| Importar CSV | trata na entrada (duplicatas, erros de digitação, DIVERSOS, textos) e baixa o relatório |

## Semana de campo (09 a 13/11/2026)
Os boletins B1 a B10 estão no dossiê impresso e **não foram digitados aqui**. Para lançá-los: aba Lançamentos (RDO do dia, equipamentos, recebimentos, FVS, custos, fechamento do plano semanal). Depois, escolha a data **13/11** no topo: o painel "Conferência" compara com os números de controle (42.194,4 HH e R$ 10.055.668,57). Para o boletim surpresa: use o RDO do dia (equipe prevista já preenchida, só ajustar presença, horas e quantidade).

## Dados e tratamento
`dados/` tem os 30 CSV tratados. `python3 scripts/tratar_dados.py "<planilha .xlsx>"` regenera tudo (CSV, `dados/_log_tratamento.csv` e `docs/qualidade-dos-dados.md`). Resultado na data de corte (06/11): 459 linhas de mão de obra, 38.667,4 HH, custo direto R$ 9.107.934,43 e 112 pedidos, **todos iguais aos números de controle**.

## Testes
`node tests/calc.test.js` confere o motor de cálculo (inclui M1: A23→A26→A35→A36 em 117 du; M3: OEE 30,8%; M4: as 7 fases em 16/10) (`wwwroot/js/calc.js`) contra os números de controle e contra o D12 do grupo: linha de base no du 233, VP de R$ 14,75 mi em 13/11, BAC R$ 41.225.587,86, controles de 06/11.

## O que conferir antes de entregar
- **Enunciado R1 a R12:** os testes de aceitação detalhados do enunciado não foram enviados para quem montou este sistema. A tabela de telas acima segue os slides do professor (entrar, calcular, controlar, mostrar). Passe cada teste do enunciado no sistema publicado e anote o que faltar.
- **Previsão de término:** com os dados até 06/11 dá 06/05/2027 (+12 du sobre o contrato). O D12 do grupo, que usa a semana de campo e nivelamento, dá 13/05/2027 (du 260). A diferença some em parte quando a semana for lançada; o nivelamento de efetivo não está no sistema.
- **Copiloto de IA:** não implementado. Se o enunciado exigir, é a tela a acrescentar.
- **Três.js/Chart.js** vêm de CDN: o 3D e os gráficos precisam de internet. Os cálculos e as tabelas foram testados em navegador automatizado; os gráficos e o 3D foram testados só com bibliotecas simuladas, então confira no site publicado.
- **Diário de prompts:** `docs/diario-de-prompts-sistema.md` registra esta parte; cada integrante deve completar com as suas próprias conversas.

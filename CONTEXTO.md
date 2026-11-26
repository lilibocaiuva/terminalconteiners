# CONTEXTO.md — comece toda conversa com a IA por este arquivo

**Caso.** Terminal Baía Norte (Candeias/BA): terminal retroportuário de contêineres (pátio, gates e armazém CFS). Dados sintéticos criados para a disciplina ENG037 (UFBA 2026.2, prof. Lucas Magalhães). Grupo 4.
**Datas.** Início 27/04/2026 · corte do histórico 06/11/2026 · semana de campo 09 a 13/11/2026 · status das análises 13/11/2026 · contrato 19/04/2027 · multa R$ 26.700/du · ganho operacional R$ 45.300/du · limite 185 pessoas no canteiro · meta de PPC 80%.
**Sistema.** Site estático (`wwwroot/`) com Supabase (banco, tempo real e Edge Function) e Three.js (3D). Sem build, além de `scripts/gerar-env.js`. Publicado em https://lumeconsultoria.vercel.app. Banco: schema `pcp` do projeto Supabase compartilhado com o LifeOS (`public`) e com `ceramica`, uma tabela por CSV (nome do CSV sem o número: `15_rdo_mao_de_obra` → `pcp.rdo_mao_de_obra`), com `origem` (IMPORTACAO/TELA), `lancado_por`, `lancado_em` e `hash`. **Acesso livre, sem login:** para lançar, escolhe-se "Seu nome" (6 integrantes), que vai para `lancado_por`; sem login, o banco só aceita `origem = TELA` com esses nomes e só apaga linhas da tela. **Copiloto:** Edge Function `copiloto` (Gemini `gemini-2.5-flash`, secret `GEMINI_API_KEY`; aceita Claude se a chave for `sk-ant-`) que responde só com o resumo do `calc.js` e cita a fonte. **Nunca rodar `supabase/schema.sql`** (começa com `drop schema pcp cascade`); mudanças no banco vão em `supabase/*.sql`, sem criar nem apagar tabelas. Sem senha no repositório: as chaves entram por `env.js`, gerado no deploy (só a chave `anon`).

## Convenções
- Os nomes de tabela e de coluna são exatamente os do dossiê (`dic_campos` na planilha). Não renomear.
- Datas AAAA-MM-DD. Decimal com ponto nos CSV. Valores monetários em R$.
- Telas novas ficam em arquivo próprio (`js/semana.js`, `js/copiloto.js`, `js/modelo3d.js`) para mexer o mínimo no código da Lígia.
- Tudo o que o cliente vê deve ser entendido por um leigo: semáforo de cores (verde pronto, azul no ritmo, amarelo atrasado, vermelho segurando a entrega, cinza não começou), frases curtas em português simples e o número técnico sempre com a leitura ao lado.
- `wwwroot/js/store.js` é a única camada que conhece o banco: lê cada tabela de `pcp` e devolve tudo como texto, igual ao CSV, para `calc.js`.
- `wwwroot/js/calc.js` contém **todos** os cálculos (funções puras, sem tela). Mudou fórmula → rode `node tests/calc.test.js`.
- `dados/` tem os CSV **já tratados**. Quem trata é `scripts/tratar_dados.py`; cada correção vai para `dados/_log_tratamento.csv`.

## Definições usadas nos cálculos
- **Dia útil do projeto (du):** coluna `dia_util_projeto` da tabela 11. du 1 = 27/04/2026.
- **Duração (atividades de esforço):** `ceil(quantidade × RUP orçada ÷ (equipe da tabela 07 × 8 h))`. Atividades de duração fixa usam `duracao_fixa_du`.
- **Rede:** TI = término→início, II = início→início, com defasagem em du. Linha de base termina no du 233 (05/04/2027).
- **VP** = Σ (fração planejada × orçamento da atividade, tabela 12), fração linear entre início e fim da linha de base. **VA** = Σ (quantidade executada acumulada ÷ orçada, limitada a 100% × orçamento). **CR** = custo direto apropriado (tabela 20, sem a categoria INDIRETO). **IDP** = VA÷VP, **IDC** = VA÷CR, **EAC** = BAC÷IDC.
- **Previsão de término:** concluídas com data real; em andamento no ritmo médio real (quantidade ÷ du desde o início); não iniciadas com a duração do plano a partir do 1º du após o status. Sem nivelamento de efetivo.
- **PPC** = pacotes concluídos ÷ pacotes planejados (tabela 21), por semana e acumulado. Causas normalizadas em maiúsculas.
- **RUP real** = HH apontados (tabela 15, normais + extras) ÷ quantidade executada (tabela 16).
- **Data-limite de pedido** = data de uso − lead time (tabela 08) − margem (5 du; 10 du para itens cujo fornecedor principal é F03). Alerta 10 du antes.
- **Disponibilidade do equipamento** = (disponíveis − corretiva − preventiva) ÷ disponíveis. **MTBF** = horas operando ÷ falhas. **MTTR** = horas de corretiva ÷ falhas.
- **OEE do posto** = disponibilidade × desempenho × qualidade (tabela 27), comparado ao previsto da tabela 26.

- **M1 (sub-rede):** só as 11 atividades da folha e só as ligações entre elas, tudo liberado no dia 0; início = 0 sem predecessora, término = início + duração. **M3:** OEE de um turno da tabela 27 pelo Anexo D.
- **PPC:** concluído = realizado ≥ 97% da meta (Anexo D); o campo `concluido` da tabela 21 segue essa regra.

## Números de controle (dossiê, seção 5)
06/11/2026: 459 linhas de mão de obra, 38.667,4 HH, custo direto R$ 9.107.934,43, 112 pedidos. 13/11/2026: 42.194,4 HH e R$ 10.055.668,57 (só fecham depois de lançar os boletins B1 a B10).

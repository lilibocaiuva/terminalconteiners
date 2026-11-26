# Guia de digitação da semana de campo (boletins B1 a B10, 09 a 13/11/2026)

Fonte: anexo "Boletins da semana de campo" do **G4 - Dossiê do grupo - Terminal Baía Norte.docx**, na pasta do professor (Materiais das Aulas › 2026.11.16 - Materiais do Trabalho › Grupo 4).

O enunciado (seção 2.2, R3) pede a semana lançada **pelas telas, não por importação**, e por **pelo menos três integrantes diferentes**.

## Antes de começar
1. Abra https://lumeconsultoria.vercel.app → **Lançamentos** → escolha **Seu nome** no topo. Cada pessoa usa o próprio nome: é assim que o professor vê quem lançou.
2. Acompanhe pela tela **Semana de campo**. Cada boletim mostra "esperado × lançado" e vira **completo** quando todas as linhas entram. No fim, os controles de 13/11 devem ficar verdes: **42.194,4 HH** e **R$ 10.055.668,57**.
3. Lançou errado? Na própria tela, a lista "Lançados por este sistema" tem o botão **remover**.

## Sugestão de divisão (mínimo 3 pessoas)
| Pessoa | Boletins | Linhas |
|---|---|---:|
| 1 | B2, B3 e B4 (RDO e equipamentos de 09, 10 e 11/11) | 51 |
| 2 | B5 e B6 (RDO e equipamentos de 12 e 13/11) | 47 |
| 3 | B7 e B8 (suprimentos, FVS, ocorrências e restrições) | 38 |
| 4 | B9 (custos) | 25 |
| 5 | B1 + B10 (plano semanal, lançado uma vez no fechamento) | 6 |

## Como lançar cada boletim

### B1 e B10 — Plano semanal (tela "Plano semanal (Last Planner)")
- **Lance cada pacote uma vez só**, no fechamento (B10), com meta, realizado e concluído juntos. O banco não edita linha: lançar no B1 e de novo no B10 contaria o pacote duas vezes no PPC. A tela Semana de campo marca o B1 e o B10 como completos com as mesmas 6 linhas.
- `semana` = **2026-S46** · `data_inicio_semana` = **09/11/2026**.

| Pacote | Atividade | Meta | Realizado | Concluído | Causa |
|---|---|---:|---:|:-:|---|
| PK0088 | A05 | 3,58 | 3,85 | 1 | |
| PK0089 | A09 | 32,9 | 34,9 | 1 | |
| PK0090 | A11 | 472,7 | 0 | 0 | SERVICO_ANTERIOR |
| PK0091 | A13 | 848,5 | 0 | 0 | SERVICO_ANTERIOR |
| PK0092 | A14 | 201,0 | **80,2** | 0 | CHUVA |
| PK0093 | A23 | 2.644 | 2.705 | 1 | |

- **PK0092:** o dossiê manda "realizado = soma dos RDOs", que dá 45,1 + 35,1 = **80,2**, e não o 80,3 impresso. O encarregado e a unidade vêm sozinhos ao escolher a atividade.

### B2 a B6 — RDO do dia (tela "RDO do dia") + equipamentos (tela "Equipamentos · Apontamento diário")
- **RDO do dia:** escolha a data e a atividade. A equipe prevista já vem preenchida; ajuste **presente**, **horas normais** e **horas extras** como no boletim. Depois preencha a quantidade executada, a ocorrência e as horas perdidas. Um clique grava a mão de obra e a produção juntas.
- **Armadilha da tabela do Word (produção):** nas linhas **sem ocorrência**, os valores do dossiê estão deslocados uma coluna para a esquerda. Exemplo do B2, A09: "8,85 | t | 0,0 | 0,0 | 0,0 | 0,0 | Hora extra autorizada" quer dizer quantidade 8,85, ocorrência vazia, horas perdidas todas 0 e observação "Hora extra autorizada". Nas linhas **com CHUVA**, as colunas estão certas.
- **A14 em 12 e 13/11 e A05 em 13/11:** a A05 não tem equipe; lance só a produção, 3,85 (%).
- **Equipamentos:** uma linha por equipamento e por dia, com `horas_disponiveis` = 8.
- **B5 e B6:** **MUN-01, PTA-03 e PTA-04 entram sem atividade** (deixe "id_atividade" em "—"), com 8 h ociosas e horímetros de 5.653,6, 7.942,0 e 6.782,0. Aqui também a tabela do Word está deslocada nessas linhas.

| Boletim | Data | Mão de obra | Produção | Equipamentos |
|---|---|---:|---:|---:|
| B2 | 09/11 | 6 | 2 | 9 |
| B3 | 10/11 (chuva 21,5 mm) | 6 | 2 | 9 |
| B4 | 11/11 | 6 | 2 | 9 |
| B5 | 12/11 | 8 | 3 | 12 |
| B6 | 13/11 | 8 | 4 | 12 |
| **Total** | | **34** (3.527,0 HH) | **13** | **51** |

### B7 — Suprimentos
- **Pedidos** (tela "Suprimentos · Pedido de compra"): 9 pedidos (PC0056, PC0116, PC0143, PC0082, PC0105, PC0058, PC0039, PC0102, PC0111).
  - Digite o número do pedido do boletim por cima do número automático.
  - "Expr." = frete expresso (1 = sim).
  - Data de entrega fica vazia.
- **Recebimentos** (tela "Suprimentos · Recebimento e saída de estoque", tipo **ENTRADA**): 7 linhas.
  - `quantidade` = **quantidade aceita**, `id_pedido` = o pedido e `documento` = **NF-PC00xx** (padrão do histórico).
  - Não precisa mexer no pedido: o sistema considera entregue o pedido que tem entrada no estoque, e a diferença entre o pedido e o aceito vira a rejeição da FVM. Exemplo: PC0110 com 1.081 pedidos e 902 aceitos dá 178,9 rejeitados.
- **Requisições** (mesma tela, tipo **SAIDA**): 5 linhas com data **13/11**, atividade e documento `RM-Axx-XXX-2026-S46` do boletim.

### B8 — Qualidade, segurança e restrições
- **FVS** (tela "Qualidade · Inspeção de serviço (FVS)"): FVS0031 (12/11, A09, GALPAO, lote 6, 14 itens, 0 reprovados, APROVADO) e FVS0032 (13/11, A23, PCH, lote 8, 13 itens, APROVADO).
- **Ocorrências** (tela "Segurança · Ocorrência"):
  - OC003: 11/11, QUASE_ACIDENTE, A23, PED, 0 dias, hora extra 0, chuva 1;
  - OC004: 13/11, ACIDENTE_COM_AFASTAMENTO, A23, PED, 18 dias, hora extra 0, chuva 1.
- **Restrições** (tela "Restrições do lookahead"): 13 linhas.
  - As **ATUALIZADAS** entram como linha nova, com o **mesmo código** (ex.: R019) e o status novo. O sistema considera a última lançada (teste em `tests/calc.test.js`).
  - **R028** fica com remoção vazia e status BLOQUEIA; a tabela do Word deslocou o "BLOQUEIA" para a coluna de remoção.
  - **R061** e **R063** são novas, com remoção vazia e status EM_ANDAMENTO.

### B9 — Custos (tela "Custos · Lançamento apropriado")
- 25 lançamentos, de L00338 a L00362, com data **13/11** (competência). Digite o código do boletim por cima do automático.
- **L00362 é INDIRETO:** EAP 1.9, **sem atividade**, valor R$ 50.684,72, documento ADM-2026-S46. A tabela do Word está deslocada nesta linha.
- Os outros 24 somam o custo direto da semana, R$ 947.734,14. Com eles, o custo direto até 13/11 fecha em R$ 10.055.668,57.

## Conferência final
Na tela **Semana de campo**:
- B1 a B10 **completos**;
- "Integrantes que lançaram" ≥ 3;
- HH digitados na semana = 3.527,0;
- controles de 13/11 em **CONFERE**.

Se algum controle não bater, a tabela "Lançado pela tela, por tipo" mostra onde falta linha.

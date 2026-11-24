# Relatório de qualidade dos dados — Terminal Baía Norte (G4)

Gerado por `scripts/tratar_dados.py` a partir de `G4 - Base de dados - Terminal Baía Norte.xlsx` (histórico até 06/11/2026).
Cada correção está em `dados/_log_tratamento.csv` (tabela, chave, campo, antes, depois, regra). Os CSV tratados estão em `dados/`.

## O que foi encontrado e o que foi feito

| # | Problema | Tabela | Quantos | Tratamento |
|---|----------|--------|--------:|------------|
| 1 | Linhas duplicadas (mesmo dia, atividade, função e valores) | 15 RDO mão de obra | 8 | Removidas, mantendo a primeira. |
| 2 | Erro de digitação (quantidade 10× a normal da atividade) | 16 RDO produção | 3 | Dividido por 10. Os casos: 2026-09-14/A23, 2026-09-16/A23, 2026-09-30/A08. |
| 3 | Custos no centro de custo DIVERSOS (sem atividade) | 20 Custos apropriados | 9 | Atividade recuperada pelo documento (RM-Axx) ou pelo equipamento apontado na semana (LOC-xxx). |
| 4 | Mesma causa escrita de formas diferentes (`Terceiros `, `chuva`) | 21 Plano semanal | 3 | Padronizado em maiúsculas, sem espaços sobrando. |

## Conferência com os números de controle do dossiê (data de corte 06/11/2026)

| Indicador | Sistema (após tratamento) | Controle | Situação |
|-----------|--------------------------:|---------:|----------|
| Linhas de mão de obra (tab. 15) | 459 | 459 | confere |
| Homens-hora (normais + extras) | 38,667.4 | 38,667.4 | confere |
| Custo direto apropriado (R$, sem INDIRETO) | 9,107,934.43 | 9,107,934.43 | confere |
| Pedidos de compra (tab. 18) | 112 | 112 | confere |

O custo direto do controle exclui a categoria INDIRETO (administração local, item 1.9 da EAP); somando tudo o total é R$ 10,494,335.89.

## Verificações que não acharam problema

- Chaves duplicadas em 16, 17 e 18; atividades inexistentes em qualquer tabela de execução.
- Datas incoerentes na tabela 18 (entrega antes do pedido, pedido antes da requisição). As 38 entregas vazias são pedidos ainda em aberto, não erro.
- Horas dos equipamentos (tab. 17): operando + manutenção + ociosas fecha com as disponíveis; o horímetro nunca anda para trás.
- Entradas de estoque (tab. 19) batem com quantidade pedida − rejeitada no recebimento (FVM).
- Operação (25 a 28): sem duplicatas, e paradas nunca passam do tempo programado.

## Pontos para o grupo conferir (não alterados)

- **A08, folha da semana 41 (L00248): R$ 1.947,00**, contra ~R$ 28 mil a R$ 36 mil nas outras semanas. Pode ser erro, mas o total do custo direto só fecha com o valor original, então foi mantido.
- **Plano semanal:** 9 pacotes foram marcados como concluídos com realizado até 2% abaixo da meta (ex.: PK0010, PK0037). Foi respeitado o critério de quem apontou; o PPC do sistema usa o campo `concluido`.
- **Atividade A23 (pavimento), 38 mil m² apontados:** depois da correção dos dois erros de digitação, o acumulado fica em ~29,4 mil m² (61% do orçado). Conferir com o boletim de campo.

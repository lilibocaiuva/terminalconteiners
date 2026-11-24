# Diário de prompts — Sistema de PCP (Parte 2)

Registro do que foi pedido à IA (Claude) na construção do sistema, o que ela entregou, o que deu errado e o que o grupo precisa conferir. Completar com as conversas de cada integrante.

| # | Pedido (resumo) | O que a IA fez | O que foi conferido / corrigido |
|---|---|---|---|
| 1 | Adaptar o sistema que a Ligia já tinha (VLTManager) ao que o professor pediu, mantendo o visual | Trocou o backend em C# por Supabase e manteve menu, cores, cards e login | Primeira versão usava nomes de coluna **chutados**, porque os CSV ainda não tinham sido enviados |
| 2 | Enviado o dossiê do Grupo 4 | Incluiu a geometria real das zonas e o painel de conferência | A zona de cada atividade havia sido **assumida**; depois substituída pelo campo `id_zona` da tabela 03 |
| 3 | Enviada a base completa (30 tabelas, com dicionário) e os documentos D10, D12 e os slides do enunciado | Reescreveu os cálculos com as colunas reais; criou o tratamento de dados e os formulários | Ver abaixo |
| 4 | "Faça o que achar melhor e termine o trabalho" | Rede (CPM), valor agregado, PPC, RUP, efetivo, compras, equipamentos, OEE, 3D, importação, lançamentos | Testes automáticos e em navegador |

## Erros da IA encontrados e corrigidos
- Primeira lógica de tratamento comparava a quantidade digitada só com o arquivo importado; com poucas linhas a mediana ficava errada e o erro de digitação passava. Passou a usar a mediana do histórico já gravado.
- No RDO do dia, o campo "ocorrência" era buscado por `id` e o formulário tem `name`; o teste em navegador pegou o erro (salvar falhava).
- Na revisão do código notou-se que, no modo demonstração, importar o mesmo CSV duas vezes duplicaria as linhas da base (a comparação só olhava os lançamentos locais). Passou a comparar com a base carregada; depois o teste de importação confirmou que a linha repetida é ignorada.

## Validações feitas com números do grupo
- Duplicatas na mão de obra: 8 linhas removidas → 459 linhas e 38.667,4 HH, iguais ao controle.
- Custo direto: R$ 9.107.934,43 só fecha **sem** a categoria INDIRETO; a IA identificou isso comparando o total com o controle.
- Rede: a linha de base calculada termina no du 233 e o VP em 13/11 dá R$ 14,75 mi, os mesmos valores do D12.
- OEE previsto dos postos bate com a tabela do D12 (81,0%, 72,7%, 71,2%...).

## Decisões que cabem ao grupo
- Três quantidades 10× maiores foram divididas por 10 (A23 em 14/09 e 16/09; A08 em 30/09). A A08 confirma: o acumulado fecha em 315 m³, igual ao orçado.
- Nove custos em DIVERSOS foram apropriados pelo documento ou pelo equipamento apontado na semana; ver `dados/_log_tratamento.csv`.
- Custo A08 da semana 41 (R$ 1.947,00) parece baixo, mas foi mantido porque o total só fecha com ele.

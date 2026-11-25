# Diário de prompts — G4 Terminal Baía Norte (ENG037 · UFBA · 2026.2)

**Grupo 4:** Caíque S. Barreto, Daniele S. C. de Andrade, Jorge L. S. Santos Jr., Ligia V. Bocaiuva, Livia S. de Carvalho e Luma B. F. da Silva
**Ferramenta de IA:** Claude (Anthropic), em conversas no claude.ai e no Claude Code.
**Regra do grupo:** cada entrada diz o que foi pedido, o que a IA fez, o que ela errou ou deixou de fora e como o grupo corrigiu. Quem assina responde: nenhum número vale só porque a IA calculou.

Arquivos por integrante nesta pasta:

| Integrante | Arquivo | Escopo |
|---|---|---|
| Jorge L. S. Santos Jr. | este arquivo, seção abaixo | Parte 2 (sistema): conferência, banco, M1/M3/M4, R7/R10/R12 |
| Ligia V. Bocaiuva | `diario-de-prompts-sistema.md` | Parte 2 (sistema): primeira versão, tratamento, cálculos, telas, 3D |
| Caíque S. Barreto | `diario_de_prompts_G4_Caique.md` | D7, D8, D10, D12 e folha M4 |
| Livia S. de Carvalho | `diario_de_prompts_G4_Livia.md` | Parte 3 e folha M6 |
| Daniele S. C. de Andrade | (a incluir) | |
| Luma B. F. da Silva | (a incluir) | Base tratada, D1, D2, D5, D6, Gantt |

---

## Jorge L. S. Santos Jr. — 24/11/2026

### Entrada J1 — Estudar antes de programar
- **Pedido:** ler o enunciado, o dossiê, as pastas do professor e da equipe e o zip do sistema da Lígia, e montar um estudo antes de escrever código.
- **O que a IA fez:** leu os documentos e conferiu o sistema requisito a requisito.
- **Erro ou limite:** o README do sistema dizia que os testes R1 a R12 "nunca chegaram", porque só os slides tinham sido usados.
- **Correção:** a IA achou o texto completo dos testes no `.docx` do enunciado, na pasta do G4 do professor. Resultado: 9 requisitos atendidos e 3 com ajuste pequeno (R7, R10 e R12).

### Entrada J2 — Base bruta × base tratada × dossiê
- **Pedido:** refazer os cálculos a partir da base bruta e comparar com a base tratada e com os números de controle.
- **O que a IA fez:** leu a tabela 15 bruta e achou as mesmas 8 duplicatas (467 → 459 linhas). Conferiu 38.667,4 HH, R$ 9.107.934,43 e 112 pedidos.
- **Dúvida resolvida:** a Lígia tinha deixado em aberto 9 pacotes "concluídos" com realizado até 2% abaixo da meta. O Anexo D define concluído como ≥ 97% da meta, e o campo `concluido` coincide com essa regra em todas as semanas.
- **Limite:** a planilha tratada da Luma (`G4_Base_TRATADA`, .xlsx) não pôde ser aberta pelo conector. A comparação ficou pendente.

### Entrada J3 — Semana de campo somada antes de digitar
- **Pedido:** confirmar que os boletins B1 a B10 fecham os controles de 13/11.
- **O que a IA fez:** somou 34 linhas de mão de obra (3.527,0 HH) e o custo direto da semana (R$ 947.734,14), sem o L00362 (INDIRETO). Os totais dão 42.194,4 HH e R$ 10.055.668,57, iguais ao dossiê.
- **Cuidados para quem digita:** MUN-01, PTA-03 e PTA-04 entram sem atividade; o L00362 é INDIRETO; o realizado do PK0092 é a soma dos RDOs (45,1 + 35,1 = 80,2), não 80,3.

### Entrada J4 — A IA errou uma folga na M1, e o teste pegou
- **Pedido:** calcular à mão a sub-rede da folha M1 para virar teste do sistema.
- **Erro da IA:** na conta manual, a IA deu folga de 15 du para a A25. Ela usou o fim da sub-rede (110) como término mais tarde, em vez do início da sucessora A35 (104).
- **Correção:** quando a função `subrede()` foi escrita e testada, o sistema deu folga 9. A conta foi refeita (término mais tarde 104 − término cedo 95 = 9) e o estudo foi corrigido. Caminho crítico: A23 → A26 → A35 → A36, 117 du. **Lição:** a conta manual também precisa de conferência.

### Entrada J5 — Banco no projeto Supabase compartilhado
- **Pedido:** criar o banco sem projeto novo (limite de 2 projetos gratuitos), num schema separado do LifeOS e do trabalho de ENGN62.
- **O que a IA fez:** preparou o schema `pcp` para o projeto existente (aplicado depois da aprovação do Jorge), com uma tabela por CSV, os tipos do dicionário, as colunas `origem`/`lancado_por` e `hash` único. Também adaptou só o `store.js`, para não mexer nos cálculos e nas telas da Lígia.
- **Erro ou limite:** a primeira proposta da IA mantinha a tabela genérica da Lígia (JSON por linha). O Jorge pediu "banco limpo para o professor", com uma tabela por CSV. Além disso, a primeira migração esperou a confirmação do `DROP SCHEMA` e expirou.
- **Correção:** o schema foi refeito como uma tabela por CSV. A camada de dados foi testada contra um Supabase simulado (gravar, bloquear duplicata, ler, remover) antes do commit.

### Entrada J6 — Fontes de estudo
- **Pedido:** incluir videoaulas em português no plano de estudo.
- **Limite:** a busca na web não devolveu links diretos de boas aulas no YouTube para todos os temas.
- **Correção:** foram indicadas as aulas gravadas do professor (pasta "Materiais das Aulas"), a aula da ENAP sobre escopo, tempo e custos, e termos de busca para os outros temas, sem links inventados.

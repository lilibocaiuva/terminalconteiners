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

### Como eu usei a IA (leitura rápida antes das entradas)

Usei a IA como **executora sob regras minhas**, não como autora. Planejei, defini os limites, revisei cada resultado na tela e no banco e mandei refazer quando não estava bom. As entradas J1 a J51 mostram, uma a uma, o que pedi, o que a IA fez, onde errou e como corrigimos. Este resumo junta o raciocínio.

**1. O que eu pensei antes de pedir código**
- **Estudar antes de programar (J1, J2):** pedi para ler o enunciado, o dossiê e o sistema da Lígia e para conferir a base bruta contra a tratada e contra os números de controle. Só depois veio o código.
- **Não reescrever o que funcionava (decisão de 23/11):** a stack da Lígia já atendia R1 a R12. Reescrever arriscaria o prazo, então a regra foi acrescentar funções novas, nunca alterar as dela.
- **Banco limpo e seguro (J5, J8):**
  - schema próprio (`pcp`) no Supabase, por causa do limite do plano gratuito;
  - uma tabela por CSV;
  - sem login, mas com a proteção no banco: só se apaga o que foi lançado pela tela, nunca a base.

**2. As regras que eu impus à IA (valem para todas as entradas)**
- **Banco:** nunca rodar `schema.sql`, que começa com `drop`. Mudança no banco vai num `.sql` novo, idempotente e sem drop de tabela.
- **Chaves:** a `service_role` nunca vai a lugar nenhum; as chaves de API ficam só nos secrets do Supabase, nunca no repositório nem no chat.
- **Fluxo de trabalho:** uma branch e um PR por item, merge commit, `node tests/calc.test.js` e o CI passando antes de cada merge.
- **Segurança na apresentação:** todo recurso novo fica atrás de uma chave liga/desliga em `config.js`, para eu voltar à versão anterior na hora (`?recursos=0`, `?3d=0`).
- **Registro:** cada erro da IA vai para este diário, com a correção.

**3. O que eu idealizei (as ideias de produto foram minhas)**
- **Quem lança:** cada linha com o nome de quem lançou (J13) e o tempo real entre os integrantes (J14).
- **Copiloto:** responde só com os números do sistema e cita a fonte (J16, J25, J40). Escolhi o Gemini por custo.
- **3D:** 3D da obra para leigos (J26) e, depois, as rodadas 1 e 2 (J45, J46).
- **Visual:** cara de produto de consultoria, com o nome Lume e o redesign pelo Claude Design (J33, J43).
- **Apresentação ao vivo:** modo apresentação, ensaio sem sujar a base e boletim por foto (onda 3).
- **Interatividade:** gráficos e cards no padrão do projeto de gestão da cerâmica (J48).

**4. O que eu corrigi na IA (achei olhando o resultado)**

| O que eu vi | O que eu mandei fazer | Entrada |
|---|---|---|
| Tela de entrada pedia "e-mail do grupo" | Entrar pelo nome de usuário | J44 |
| O botão do menu lateral sumia ao recolher | Corrigir e testar abrir e fechar | J44 |
| Nome "PCP…" sem identidade | Trocar para "Lume Consultoria" | J44 |
| O 3D "parecia gráfico de barras" | Pesquisar referências (4D/BIM) e refazer em itens | J45 |
| Ainda tinha texto demais no 3D | "Uma criança na rua tem de entender": anéis, cores e cartões | J46 |
| Diário em Google Docs, fora do padrão do grupo | Gerar em `.md` | J47 |
| Endereço antigo `pcp-vlt` ainda no ar | Remover pelo painel da Vercel | J45 |
| Curva S sem reação ao mouse | Dica com VP, VA, CR, IDP e IDC, como na cerâmica | J48 |

**5. Onde a conferência pegou erro da própria IA**
- O teste automático pegou uma folga errada na M1 (J4).
- A primeira versão do Tour falava em "1.365 contêineres previstos", um número que vinha do desenho, não dos dados. Ele foi trocado pelo avanço real de cada quadra (J45).
- Nos testes do Copiloto, apareceram erros de chave e de cota: veio o modelo reserva (J25, J40, J47).
- Os números de controle do dossiê (06/11: 459 linhas, 38.667,4 HH, R$ 9.107.934,43, 112 pedidos) são conferidos na tela e nos testes. Nenhum número vale só porque a IA calculou.

**6. Ferramentas e habilidades usadas**
- **Claude Code** (agente que programa no meu computador), com:
  - **conectores:** Supabase (SQL, migrations e Edge Functions), Google Drive (dossiê, enunciado e diários) e GitHub (PRs e testes automáticos no CI);
  - **publicação:** Vercel, pela linha de comando;
  - **teste:** navegador para conferir cada tela, e pesquisa na web para as referências de mercado.
- **Skills do Claude:**
  - deck de slides para a apresentação de venda (13 slides com notas);
  - páginas e artefatos;
  - referência da API do Claude para o Copiloto.
- **Claude chat:** prompt de estudo dos temas do semestre, com simulado.
- **Claude Design:** redesign visual.
- **Gemini (Google AI Studio):** o modelo de IA dentro do produto (Copiloto, leitura de boletim por foto e relatório), com a chave nos secrets.

**7. O que eu aprendi sobre usar IA em engenharia**
- Dar contexto e regras antes de pedir, e pedir em itens pequenos, testáveis e reversíveis.
- Conferir todo número com uma fonte independente (dossiê, tabela, folha manuscrita).
- Exigir que a IA cite a fonte e diga o que não sabe.
- Olhar o resultado como o cliente leigo vai olhar, e mandar refazer quando não comunica.

---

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

### Entrada J7 — Entrega: GitHub, PRs e publicação na Vercel (24/11/2026, Claude Code)
- **Pedido:** descompactar `pcp-g4-pronto.zip`, subir o repositório `pcp-vlt` (main + 4 branches) para `lilibocaiuva/terminalconteiners`, abrir e mesclar os PRs na ordem infra-supabase-pcp → conferencia-caderno → ajustes-r7-r10-r12 → docs-entrega, rodando `node tests/calc.test.js` antes de cada merge, e publicar com `npx vercel --prod`. Regras: não criar nem apagar tabelas no schema `pcp` e não reescrever o código da Lígia.
- **O que a IA fez (andamento):**
  - Descompactou o zip e conferiu o repositório. As 4 branches estão empilhadas em linha (cada uma sai da anterior), então a ordem pedida mescla sem conflito.
  - Conferiu que não há chave no Git: `wwwroot/env.js` vai vazio e é gerado no build por `scripts/gerar-env.js`. Também conferiu que o build da Vercel não toca no banco. O `supabase/schema.sql` começa com `drop schema if exists pcp cascade` e **não foi executado**.
  - Rodou o teste nas 5 branches antes de tudo: "Tudo certo." em todas.
  - **Limite:** o `gh` não estava instalado. A IA instalou o GitHub CLI oficial pelo winget. O login no GitHub ficou com o Jorge.
  - O Jorge fez o login do `gh` (conta jjorgejunior, permissão de escrita no repositório). A IA subiu as 5 branches e abriu os PRs #1 a #4 para `main`.
  - Mesclou os PRs na ordem pedida (#1 infra-supabase-pcp, #2 conferencia-caderno, #3 ajustes-r7-r10-r12, #4 docs-entrega). Usou merge commit, não squash, para as branches empilhadas não ficarem com commits repetidos. Antes de cada merge, rodou `node tests/calc.test.js` na branch do PR: "Tudo certo." nos 4 e também na `main` final.
  - Publicou a `main` na Vercel com `npx vercel --prod --build-env SUPABASE_URL=... --build-env SUPABASE_ANON_KEY=...`, usando as configurações do `vercel.json` (build `node scripts/gerar-env.js`, pasta `wwwroot`). Endereço: **https://pcp-vlt.vercel.app**. A chave usada é a `anon` (a IA conferiu no próprio token que o papel é `anon`). A `service_role` não foi usada em lugar nenhum.
  - Conferência do site publicado: `index.html` manda para o login, o `env.js` tem a URL do projeto `cpdyuzowbluqxracbsyn` e o `CFG` usa o schema `pcp`. Sem login, a API responde "permission denied". Isso mostra que o schema está exposto e que o RLS barra quem não entrou.
  - Conferência do banco por SQL, só leitura: 31 tabelas em `pcp`, todas com RLS e 3 políticas (ler, lançar, remover só para `authenticated`). `anon` não tem permissão. As tabelas estavam vazias. A IA simulou o botão "Carregar dados tratados do repositório" fora do banco: as 4.706 linhas dos 30 CSV batem em colunas e tipos com as tabelas, e nenhuma linha repete o hash.
  - Sem login de integrante, a IA testou o mesmo código no próprio computador, em modo demonstração. O dashboard e os gráficos abrem sem erro no console. Os resultados batem com o caderno: M1 com caminho crítico A23 → A26 → A35 → A36 (117 du), M3 com OEE do PT03 em 29/09, turno 1, de 30,8%, e M4 com a tabela por fase. O 3D desenha as zonas coloridas pelo avanço, e o clique na zona PVZ listou A24 e A31 com previsto × real.
- **O que deu errado e como foi corrigido:**
  - O `gh` não existia na máquina: foi instalado pelo winget.
  - O primeiro login do `gh` não ficou salvo: o comando não tinha rodado. A IA abriu o login numa aba do terminal e o Jorge autorizou no github.com/login/device. A IA não digita códigos de acesso nem autoriza contas no lugar do usuário.
  - `npx` foi bloqueado pela política de scripts do PowerShell (`npx.ps1`). A IA usou `npx.cmd` e não alterou a política.
  - Os terminais da IA não enxergavam o login da Vercel feito no terminal do Jorge. O deploy foi rodado na mesma aba do login.
  - A Vercel não conseguiu ligar o projeto ao repositório da Lígia (a conta da Vercel é do Jorge). O deploy saiu mesmo assim. Sem essa ligação, cada nova publicação tem de ser feita por `npx vercel --prod`.
  - O README mandava rodar `supabase/schema.sql`, que apaga o schema `pcp` inteiro. A IA pôs um aviso no topo do README para ninguém rodar de novo.
- **Pendente:** o Jorge entra no site e clica em "Carregar dados tratados do repositório". Depois disso, conferir por SQL os controles de 06/11 (459 linhas, 38.667,4 HH, R$ 9.107.934,43 e 112 pedidos).

### Entrada J8 — Sistema sem login (24/11/2026, Claude Code)
- **Pedido:** tirar e-mail e senha para que qualquer pessoa entre no sistema. Pergunta do Jorge: o login é obrigatório? Resposta: nos requisitos R1 a R12 não é. O R2 pede banco na nuvem, com o lançamento de um aparecendo para o outro, e isso não depende de login. O login veio do modelo VLTManager. O que se perde é o e-mail em `lancado_por`, que passa a ser "visitante".
- **Banco do LifeOS:** o Jorge confirmou que a base fica no mesmo projeto Supabase do LifeOS e do trabalho de Cerâmica (limite de 2 projetos gratuitos). Já estava assim: schema `pcp` separado de `public` (LifeOS) e de `ceramica`. As políticas do LifeOS filtram pelo dono do registro, então os logins da equipe não enxergam os dados pessoais do Jorge.
- **O que a IA fez:**
  - Descreveu as duas mudanças antes de fazer. O Jorge aprovou.
  - **Banco:** `supabase/acesso-livre.sql`, aplicado como migração e sem criar nem apagar tabela. O papel `anon` lê e lança em todas as tabelas, mas **só apaga linhas lançadas pela tela** (`origem = 'TELA'`). A base importada não pode ser apagada por quem não tem login. As políticas de quem tem login continuam iguais.
  - **Código:** uma linha em `wwwroot/js/store.js`. Sem login, `iniciar()` devolve o usuário "visitante" em vez de mandar para `login.html`. Telas, cálculos e 3D da Lígia não foram alterados.
  - **Teste contra o banco real, sem login:** o site abriu como "visitante" em "Banco na nuvem". Gravou duas linhas de teste, apagou a de `TELA` e recusou apagar a de `IMPORTACAO`. A linha de teste restante foi removida por SQL. `node tests/calc.test.js` deu "Tudo certo.".
- **Risco aceito:** qualquer pessoa com o link pode lançar dados. Um lançamento indevido sai pela tela (botão "remover"), e a base importada fica protegida.

### Entrada J9 — Carga da base e conferência dos controles de 06/11 (24/11/2026, Claude Code)
- **Pedido:** o Jorge pediu que a IA clicasse em "Carregar dados tratados do repositório" no site publicado e conferisse os controles.
- **O que a IA fez:** clicou no botão em https://pcp-vlt.vercel.app, sem login. As 30 tabelas foram gravadas, com 4.706 linhas no total e nenhuma recusa ou duplicata (todas com `origem = IMPORTACAO`, `lancado_por = visitante`).
- **Conferência por SQL (schema `pcp`, até 06/11/2026):** 459 linhas de mão de obra, 38.667,4 HH, custo direto de R$ 9.107.934,43 (sem INDIRETO) e 112 pedidos. **Os 4 batem com o dossiê.**
- **Conferência na tela (data 06/11):** o painel "Conferência com os números de controle" mostra CONFERE nos 4 itens. A M1 dá A23 → A26 → A35 → A36 (117 du) e a M3 dá OEE de 30,8%. Os gráficos aparecem. O 3D desenha as zonas, e o clique na zona PCH listou A23 (61% real × 100% previsto), A28 e A29.
- **Ainda falta:** em 13/11 a conferência mostra DIFERE (38.667,4 × 42.194,4 HH) até a equipe lançar os boletins B1 a B10 da semana de campo pela tela Lançamentos (pelo menos 3 integrantes).

### Entrada J10 — Novo endereço do site (24/11/2026, Claude Code)
- **Pedido:** trocar o endereço `pcp-vlt.vercel.app` por `lumeconsultoria.vercel.app`. O prazo da entrega digital passou para 2 h antes da apresentação do grupo (segunda-feira, 30/11/2026).
- **O que a IA fez:** acrescentou o domínio `lumeconsultoria.vercel.app` ao projeto da Vercel (`vercel domains add`). O domínio acompanha sozinho cada nova publicação de produção. A IA conferiu no navegador que o novo endereço abre o dashboard sem login e lê o banco. O README passou a usar o novo link.
- **Observação:** o endereço antigo `pcp-vlt.vercel.app` continua funcionando, para não quebrar links já enviados. Ele pode ser removido depois, no painel da Vercel.

### Entrada J11 — Diário no Drive e lista de pendências (24/11/2026, Claude Code)
- **Pedido:** salvar o diário do Jorge na pasta da equipe no Drive e atualizar a cada etapa, deixando claro o que foi ideia, decisão e ação dele. Também mandar um texto com tudo o que falta para ele e para a equipe. O prazo passou para 2 h antes da apresentação de segunda, 30/11.
- **O que a IA fez:** criou o diário como Google Doc na pasta "Projeto final planejamento e controle da produção", com a seção "O que foi decisão e ação do Jorge" e as entradas J1 a J11. Também escreveu a lista de pendências.
- **Erro evitado:** no Drive já havia um `diario_de_prompts_G6_Jorge_sistema.md`, mas ele é de outra disciplina (Gestão de Projetos, Cerâmica, G6). A IA não alterou esse arquivo e criou o de G4 na pasta do PCP.
- **Limite:** o conector do Drive cria arquivos mas não edita o conteúdo. Para atualizar o mesmo documento sem trocar o link, é preciso ligar o conector do Google Docs. Enquanto isso, a versão sempre atual é este arquivo no repositório.

### Entrada J12 — projeto.md e retrato do sistema (25/11/2026, Claude Code)
- **Pedido:** o Jorge perguntou se a IA estava salvando um `project.md`. Ela não estava: o `projeto.md` que ele lembrava é do sistema da Cerâmica, outra disciplina. Ele pediu um `docs/projeto.md` para o PCP, atualizado a cada etapa, e um texto com o momento do sistema, o que foi feito e o que falta, para estudar melhorias.
- **O que a IA fez:** conferiu o banco por SQL. Só há a base importada (1.203 linhas nas tabelas de execução, nenhuma com `origem = TELA`), e 13/11 ainda não fecha. Criou o `docs/projeto.md` com o momento do sistema, as decisões com quem decidiu e por quê, as pendências e uma tabela de melhorias com valor, esforço e se mexem no código da Lígia.
- **Achado:** sem login, todo lançamento sai como "visitante", mas o enunciado pede a semana de campo digitada por pelo menos 3 integrantes. A IA registrou isso como primeira melhoria: um campo "Seu nome" que vai para `lancado_por`. Esse campo precisa entrar antes da digitação começar e depende de aprovação, porque mexe no código da Lígia.

### Entrada J13 — Nome de quem lança (25/11/2026, Claude Code, branch nome-lancamento)
- **Pedido do Jorge:** um seletor "Seu nome" com os 6 integrantes, guardado no navegador e gravado em `lancado_por` em todo lançamento pela tela. Sem nome escolhido, não salva. No banco, sem login, só entra `origem = 'TELA'` com um desses nomes. Mexer o mínimo no `store.js` e na tela de lançamentos (a Lígia foi avisada pelo Jorge).
- **O que a IA fez:**
  - `store.js`: lista `EQUIPE`, nome guardado no navegador, bloqueio em `adicionar()` sem nome e `lancado_por` = nome.
  - `index.html`: o seletor no topo de Lançamentos.
  - `app.js`: liga o seletor e mostra o nome no canto da tela.
  - `supabase/lancado-por.sql`: aplicado como migração, só troca a política `livre_lanca` e não cria nem apaga tabela.
- **Teste contra o banco real:**
  - sem nome, bloqueado na tela;
  - com "Lívia", gravou `origem = TELA, lancado_por = Lívia`;
  - inserção direta com nome de fora ("Fulano") recusada pelo RLS;
  - inserção direta com `IMPORTACAO` recusada pelo RLS;
  - a linha de teste foi removida;
  - `node tests/calc.test.js` deu "Tudo certo.".
- **Cuidado registrado:** a política pedida também bloqueia a importação sem login. O botão "Carregar dados tratados do repositório" e a tela Importar CSV passam a dar erro para visitante. A base já está carregada, mas o R1 (importar CSV) precisa de atenção no teste final.

### Entrada J14 — Tempo real (25/11/2026, Claude Code, branch tempo-real)
- **Pedido do Jorge:** Supabase Realtime nas tabelas do `pcp`. Quando chegar um lançamento, recarregar os dados e mostrar "Novo lançamento de <nome>". Testar com duas abas.
- **O que a IA fez:**
  - `supabase/realtime.sql`: aplicado como migração. Acrescenta as 30 tabelas do `pcp` à publicação `supabase_realtime`, sem criar tabela e sem tocar em `public` ou `ceramica`.
  - `store.js`: função `assinar()`, que ouve INSERT e DELETE no schema e marca o que a própria aba gravou.
  - `app.js`: junta os eventos de cerca de 1 s (um RDO grava várias linhas), recarrega uma vez e mostra um aviso por pessoa.
- **Teste com duas abas, contra o banco real:**
  - a aba B lançou uma restrição como "Caíque";
  - a aba A mostrou "Novo lançamento de Caíque" e recarregou;
  - a aba B não avisou a si mesma;
  - a linha de teste foi removida e a aba A recarregou de novo;
  - `node tests/calc.test.js` deu "Tudo certo.".
- **Decisão da IA:** a remoção também recarrega a tela, mas sem aviso, porque o evento de remoção não traz o nome de quem removeu.

### Entrada J15 — Tela "Semana de campo" (25/11/2026, Claude Code, branch checklist-semana)
- **Pedido do Jorge:** uma tela com as linhas esperadas por boletim (B1 a B10), as lançadas, quem lançou e os controles de 13/11 (42.194,4 HH e R$ 10.055.668,57), ficando verdes quando baterem.
- **O que a IA fez:** criou um arquivo próprio, `wwwroot/js/semana.js`, para não mexer nas telas da Lígia. Em `index.html` entraram só o item do menu e a seção; em `app.js`, só uma linha. A tela mostra:
  - os controles de 06/11 e 13/11, com CONFERE/DIFERE;
  - quantos integrantes já lançaram (meta de 3) e os HH digitados na semana (esperado: 3.527,0 HH em 34 linhas);
  - as linhas lançadas pela tela por tipo (RDO, equipamentos, recebimentos, FVS, custos, plano semanal...), com quem lançou;
  - os cuidados de digitação da J3: MUN-01, PTA-03 e PTA-04 sem atividade; L00362 como INDIRETO; PK0092 com 80,2.
- **Limite (honesto):** o dossiê impresso com os boletins não está no repositório, no Drive acessível nem no computador. Por isso a tabela B1 a B10 ficou com o conteúdo e as linhas esperadas "a conferir no dossiê", num lugar só (`BOLETINS` em `semana.js`). Os números esperados da semana que a tela usa são só os já conferidos (J3 e seção 5 do dossiê).
- **Teste contra o banco real:** uma linha de RDO lançada como "Jorge" em 10/11 apareceu na tela (1 linha, Jorge). A linha foi removida em seguida e a tabela 15 voltou a 459 linhas. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J16 — Copiloto de IA (25/11/2026, Claude Code, branch copiloto-ia)
- **Pedido do Jorge:**
  - uma Edge Function "copiloto" que recebe `{pergunta, resumo}` e chama a API do Claude com o modelo `claude-sonnet-5-5`;
  - instrução fixa: responder só com o resumo e terminar com "Fonte: tabela, filtro";
  - a chave fica no secret `ANTHROPIC_API_KEY`, que o Jorge coloca. A chave nunca é pedida no chat;
  - limite de 10 perguntas por minuto;
  - no site, um painel lateral que monta o resumo com o `calc.js` na data escolhida.
- **O que a IA fez:**
  - `supabase/functions/copiloto/index.ts`, publicada no projeto e ativa:
    - usa o SDK oficial `@anthropic-ai/sdk`;
    - a instrução fixa trata o resumo como dado, não como instrução;
    - esforço `low`, porque é pergunta e resposta curta;
    - fallback do servidor (`fallbacks: "default"`): se o modelo recusar por política, a API tenta outro modelo na mesma chamada;
    - erros tratados pelos tipos do SDK;
    - separa a linha "Fonte:" da resposta;
    - limite de 10 por minuto por IP e no total, guardado na memória da função (sem criar tabela).
  - `wwwroot/js/copiloto.js`, arquivo próprio:
    - o botão "Copiloto" abre o painel lateral, com 5 perguntas prontas;
    - o resumo tem cerca de 7,8 mil caracteres, em blocos `[tabela; filtro]`: previsão de término, valor agregado geral e por fase, PPC por semana com Pareto, fornecedores por OTD, OEE dos postos, OEE do turno da M3, RUP, efetivo e equipamentos;
    - em `app.js` entrou só uma linha, depois do cálculo.
- **Erro corrigido:** o painel abria por baixo da barra do topo. Passou a começar abaixo dela, conferido no navegador.
- **Teste:** a chamada do site chega à função e volta com "O secret ANTHROPIC_API_KEY ainda não foi configurado no Supabase.". As 5 perguntas de teste (término previsto, IDC por fase, pior fornecedor, PPC da S45, OEE do PT03) ficam para depois que o Jorge colocar o secret. O resultado será registrado aqui. `node tests/calc.test.js` deu "Tudo certo.".
- **Limite conhecido:** o contador de 10 por minuto vale por instância da função. Se o Supabase abrir várias instâncias ao mesmo tempo, cada uma conta separado. Para um limite exato seria preciso uma tabela, e o grupo decidiu não criar tabelas.

### Entrada J17 — 3D: crítica atrasada em vermelho e equipamentos do dia (25/11/2026, Claude Code, branch 3d-alem)
- **Pedido do Jorge:** no 3D, zona em vermelho quando tem atividade crítica atrasada, e os equipamentos do dia na cena (tabela 17), conforme o Anexo B.
- **O que a IA fez:** arquivo próprio `wwwroot/js/3d-extra.js`, chamado por uma linha no fim do `atualizar3D()` da Lígia, sem mexer no resto do 3D.
  - **Vermelho:** "crítica" é folga ≤ 0 na previsão da rede na data do controle; "atrasada" é real < previsto. A zona fica em vermelho forte, diferente do vermelho claro de "avanço baixo", e a legenda lista as atividades.
  - **Equipamentos:** uma peça por equipamento apontado no último dia da tabela 17, até 7 dias antes da data. A peça fica na zona da atividade em que o equipamento trabalhou; equipamento sem atividade vai para o canteiro. Cor da peça: amarelo operando, laranja em manutenção, cinza parado. A legenda lista "equipamento → zona · horas".
- **Erros corrigidos no caminho:**
  - em 13/11 não aparecia nenhum equipamento. O último apontamento é de 06/11, exatamente 7 dias antes, e o filtro usava "< 7". Passou a "≤ 7";
  - o GALPAO ficava vermelho mas não se via: ele é semitransparente e baixo, e as zonas filhas (DES, OVA, ACS), cinza e na altura cheia, cobriam o galpão. Agora o galpão crítico fica mais opaco, e as filhas sem atividade própria acompanham o vermelho. A IA achou isso inspecionando a cor e a altura de cada peça da cena no navegador.
- **Resultado:** em 26/10, o GALPAO aparece em vermelho (A09 e A10 críticas atrasadas) e 9 equipamentos estão na cena (6 em PCH, 3 no galpão); em 13/11, só a A10. `node tests/calc.test.js` deu "Tudo certo.".
- **Limite:** o texto do Anexo B não estava disponível (nem no repositório, nem no Drive acessível). A regra foi feita a partir do pedido do Jorge e precisa ser conferida com o anexo.

### Entrada J18 — README e CONTEXTO em dia (25/11/2026, Claude Code, branch docs-atualizados)
- **Pedido do Jorge:** README e CONTEXTO sem login, sem mandar rodar `schema.sql`, com o mapa R1 a R12 atualizado e o Copiloto descrito.
- **O que a IA fez:**
  - **README reescrito:**
    - aviso para nunca rodar `schema.sql`;
    - acesso livre com "Seu nome";
    - tempo real;
    - mapa R1 a R12 com a tela Semana de campo, o 3D novo e o Copiloto;
    - seções da semana de campo e do Copiloto;
    - como publicar uma versão nova;
    - lista dos `supabase/*.sql` aplicados.
  - **CONTEXTO:** a linha "Sistema" agora fala de acesso livre, Copiloto, banco compartilhado e a proibição do `schema.sql`. Entrou uma convenção nova: telas novas ficam em arquivo próprio.
  - **Partes da Lígia mantidas:** a tabela de telas, dados e tratamento, e testes continuam, só atualizadas.
- **Correções no texto antigo:**
  - o README mandava criar usuários e rodar `schema.sql`;
  - dizia que os testes R1 a R12 "não foram enviados";
  - dizia que o 3D só tinha sido testado com bibliotecas simuladas, quando ele já foi conferido no site publicado.
- **Cuidado documentado:** a importação sem login deixou de gravar desde o item 1 (J13). Ficou escrito no README.

### Entrada J19 — Correção achada no teste final do 3D (25/11/2026, Claude Code, branch 3d-clique-filhas)
- **Como apareceu:** no teste de R1 a R12 no site publicado, o clique numa zona vermelha dentro do galpão (OVA) mostrava "Nenhuma atividade ligada a esta zona". A regra da J17 tinha pintado de vermelho as zonas filhas sem atividade própria, mas o clique delas continuava vazio. Uma zona vermelha que "não tem nada" confunde o professor.
- **Correção:** em `3d-extra.js`, a filha pintada passa a usar as informações da zona mãe no clique e na dica. Clicando em qualquer parte vermelha do galpão, aparecem o GALPAO e as atividades A08, A09 e A10, com previsto, real e situação.
- **Teste:** cliques simulados em quatro pontos do galpão mostraram o GALPAO nos quatro. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J20 — R1 a R12 no site publicado (25/11/2026, Claude Code)
- **Pedido do Jorge:** no fim dos 6 itens, passar R1 a R12 no site publicado e entregar a lista do que confere e do que falta.
- **Como foi feito:** no Chrome, em https://lumeconsultoria.vercel.app, sem login, depois da publicação dos PRs #11 a #17. A IA leu cada tela, mudou a data, abriu o 3D e clicou nas zonas.
- **Limite:** o texto exato dos testes de aceitação (enunciado, seção 2.2) não estava disponível. A conferência usou a descrição de cada requisito.
- **Resultado:**

| Req. | Situação | Evidência |
|---|---|---|
| R1 importar | ✅ com ressalva | Base no banco, 4.706 linhas. Em 06/11 os 4 controles dão CONFERE (459 linhas, 38.667,4 HH, R$ 9.107.934,43, 112 pedidos). **Ressalva:** sem login, o banco recusa a importação (efeito da política da J13), então o teste ao vivo de importar um CSV só funciona com login ou em modo demonstração. |
| R2 nuvem | ✅ | Supabase `pcp`; canal de tempo real conectado; teste com duas abas no banco real (J14). |
| R3 lançamentos | ✅ | RDO do dia e mais 10 telas; "Seu nome" obrigatório; tela Semana de campo. A semana ainda não foi digitada. |
| R4 avanço | ✅ | Avanço por fase e por atividade (previsto × real). |
| R5 valor agregado | ✅ | VP, VA, CR, IDP, IDC, EAC e curva S. O filtro de data muda os números (VP R$ 14,75 mi em 13/11 → R$ 14,03 mi em 06/11). |
| R6 PPC | ✅ | PPC semanal e Pareto (2 gráficos), PPC por encarregado. |
| R7 RUP | ✅ | 5 piores (A23 1,48×, A07 1,43×...), 5 melhores e por encarregado. |
| R8 efetivo | ✅ | Pico de 81, limite de 185, absenteísmo e hora extra, com gráfico. |
| R9 suprimentos | ✅ | 112 pedidos, 38 em aberto, 12 atrasados, OTD 26%, data-limite de pedido. |
| R10 equipamentos | ✅ | Tabela por tipo (disponibilidade, utilização, MTBF, MTTR, custo ocioso) e por unidade. |
| R11 dashboard | ✅ | Uma tela com KPIs, alertas (9 críticos, 10 de atenção) e conferência com controles e caderno. |
| R12 3D | ✅ | Zonas, 29 semanas no controle de data, clique com atividades, crítica atrasada em vermelho, equipamentos do dia. |
| Caderno | ✅ | M1 com 117 du, M3 com 30,8% e M4 por fase. |

- **Ainda falta:**
  - digitar a semana de campo; até lá, 13/11 dá DIFERE;
  - o secret `ANTHROPIC_API_KEY` e as 5 perguntas do Copiloto;
  - a divisão por boletim (B1 a B10), que depende do dossiê;
  - conferir a regra do 3D com o Anexo B;
  - decidir a ressalva do R1.

### Entrada J21 — Copiloto testado e documentos do professor achados no Drive (25/11/2026, Claude Code)
- **Pedido do Jorge:** testar o Copiloto depois de ele criar o secret, e procurar no Drive da equipe e no do professor os arquivos do G4.
- **Copiloto:** as 5 perguntas foram feitas pelo site publicado. As primeiras voltaram "secret não configurado", porque o secret ainda estava se propagando. Depois todas voltaram **"A chave ANTHROPIC_API_KEY foi recusada"**: a API da Anthropic respondeu erro de autenticação, ou seja, o valor colado não é uma chave válida. Antes disso, o Jorge tinha criado o secret com o nome "PCP IA"; a IA avisou que a função procura `ANTHROPIC_API_KEY`, e ele criou com o nome certo. **Pendente:** colar de novo uma chave válida (começa com `sk-ant-`, criada em console.anthropic.com). As respostas das 5 perguntas serão registradas depois.
- **Drive:** na pasta da equipe não havia nada novo. A IA procurou o que o Jorge tinha aberto e achou a pasta do professor "Materiais das Aulas › 2026.11.16 - Materiais do Trabalho › **Grupo 4 - Terminal Baía Norte**", com o **dossiê do G4** e o **enunciado completo**. As buscas anteriores não acharam esses arquivos porque estavam numa subpasta que a IA ainda não tinha percorrido.
- **O que mudou com o enunciado:**
  - o R1 é verificado pelos totais, que conferem; a ressalva da J20 cai;
  - o R8 pede "gráfico no dashboard", e hoje o histograma está só na tela Efetivo;
  - o Anexo B pede navegação com mouse para "girar, aproximar, arrastar", e hoje o 3D não arrasta a vista;
  - as duas "ideias para ir além" do Anexo B são exatamente o que foi feito na J17.

### Entrada J22 — Boletins B1 a B10 na tela e guia de digitação (25/11/2026, Claude Code, branch boletins-dossie)
- **Pedido:** seguir com os próximos passos usando o dossiê.
- **O que a IA fez:**
  - `semana.js`: os boletins B1 a B10 com as linhas esperadas tiradas do dossiê. Cada um mostra esperado × lançado por parte, quem lançou e a situação (não lançado, parcial ou completo). Os números esperados por tipo também saem do dossiê: 34 linhas de mão de obra, 13 de produção, 51 de equipamentos, 12 de estoque, 9 pedidos, 2 FVS, 25 custos, 6 pacotes, 13 restrições e 2 ocorrências.
  - **Guia `docs/boletins-semana-de-campo.md`:** o que vai em cada tela, uma sugestão de divisão entre pelo menos 3 pessoas e as armadilhas do dossiê:
    - a tabela do Word está deslocada nas linhas sem ocorrência e em MUN-01, PTA-03, PTA-04, L00362 e R028;
    - o PK0092 entra com 80,2;
    - cada pacote do plano semanal entra uma vez só, no fechamento;
    - recebimento entra como entrada de estoque, com o número do pedido.
- **Problema achado no `calc.js`:** o dossiê traz restrições "ATUALIZADAS" (B8). Como o banco não edita, a atualização entra como linha nova, e o sistema mostraria a restrição duas vezes. Correção mínima em `restricoes()`: vale a última linha de cada código. A base não tem códigos repetidos, então nada do que já existia muda. Entrou um teste novo em `tests/calc.test.js` (a R019 atualizada aparece uma vez só, removida). Com o código antigo, esse teste falharia.
- **Teste:** em modo demonstração, um custo L00362 lançado como "Lívia" e um MUN-01 como "Caíque" apareceram no B9 (1/25) e no B5 (1/12); "L00362 como INDIRETO" ficou "feito" e "integrantes que lançaram" ficou em 2. Os lançamentos de teste foram apagados. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J23 — R8: histograma de efetivo no dashboard (25/11/2026, Claude Code, branch dashboard-efetivo)
- **Por quê:** o enunciado verifica o R8 por "gráfico no dashboard", mas o histograma de efetivo real × previsto ficava só na tela Efetivo.
- **O que a IA fez:**
  - um card novo no dashboard, logo abaixo da curva S e do PPC;
  - é o mesmo gráfico da tela Efetivo (previsto, presente e limite de 185), montado por uma função só, para os dois nunca divergirem;
  - o título mostra o absenteísmo e o pico.
  - Em `index.html` entrou só o card. Em `app.js` (`telaEfetivo`), o gráfico existente virou uma função usada duas vezes.
- **Teste:** no navegador, o card mostra "absenteísmo 5,1% · pico 81 (limite 185)", com o gráfico desenhado. A tela Efetivo continua com o dela. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J24 — 3D: arrastar a vista (Anexo B) (25/11/2026, Claude Code, branch 3d-arrastar)
- **Por quê:** o Anexo B pede navegação com o mouse para "girar, aproximar, arrastar". O 3D da Lígia girava (arrastar) e aproximava (rolagem), mas não movia a vista.
- **O que a IA fez:** em `iniciar3D` (`app.js`), arrastar com o **botão direito**, ou com **Shift**, move o ponto de mira pelo chão, no sentido da tela. O menu do botão direito foi desligado no canvas, e a dica no topo da tela 3D explica o comando. Girar e aproximar continuam como estavam.
- **Teste:** um Shift + arraste para a direita, simulado no navegador, levou a cena para a direita (comparado por imagem antes e depois). `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J25 — Copiloto passa a usar o Gemini, e as 5 perguntas de teste (25/11/2026, Claude Code, branch copiloto-gemini)
- **Decisão do Jorge:** usar a API do **Gemini** no Copiloto, por custo. A chave que ele colou no secret não era da Anthropic, por isso o teste da J21 dava "chave recusada".
- **O que a IA fez:**
  - a Edge Function `copiloto` passou a chamar o Gemini (REST da Google, modelo `gemini-2.5-flash`, que dá para trocar pelo secret `GEMINI_MODEL`);
  - a chave vai no cabeçalho da chamada, nunca na URL;
  - a instrução fixa, o limite de 10 perguntas por minuto e a regra "Fonte: tabela, filtro" continuam iguais;
  - a função usa o primeiro secret preenchido entre `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `ANTHROPIC_API_KEY` e "PCP IA". Só vai para o Claude se a chave começar com `sk-ant-`; o caminho do Claude continua no código como alternativa;
  - o limite de saída subiu para 4.000 tokens, porque o raciocínio do Gemini 2.5 também conta nesse limite.
- **Erro no caminho:** a primeira versão só reconhecia chave do Google pelo começo "AIza". A chave do Jorge não começa assim, e a função continuou mandando para a Anthropic. A regra foi invertida: Claude só com `sk-ant-`; o resto vai para o Gemini.
- **As 5 perguntas, no site publicado, data 13/11/2026:**

| Pergunta | Resposta do Copiloto | Fonte citada | Confere com o sistema? |
|---|---|---|---|
| Término previsto da obra | 10/05/2027 | previsão de término, data de status 13/11/2026 | ✅ igual ao dashboard |
| IDC de cada fase | Projetos 0,97 · Canteiro 0,84 · Estrutura 0,99 · Equipamentos 0,85 · Sistemas 0,98 · Instalações e Comissionamento sem custo (–) | valor agregado por fase · tabelas 12, 16 e 20; até 13/11/2026 | ✅ |
| Pior fornecedor | F05 Coberturas Nordeste: OTD 0,0%, 12 dias de atraso somados | fornecedores · tabelas 18 e 19; pedidos até 13/11/2026 | ✅ (4 pedidos, nenhum no prazo) |
| PPC da S45 | 75,0% | PPC por semana · tabela 21; semanas até 13/11/2026 | ✅ (3 de 4 pacotes) |
| OEE do PT03 | 55,4% | OEE dos postos · tabelas 26 e 27; janela 31/08 a 06/11/2026 | ✅ é o OEE do período; o do turno da M3 (30,8%) fica em outro bloco do resumo |

- **Observação para a arguição:** a pergunta "OEE do PT03" é ambígua. O Copiloto respondeu com o OEE do período, que está certo. Para o turno da folha M3, pergunte "OEE do PT03 em 29/09, turno 1".

### Entrada J26 — 3D para quem não é da área, unificado com o modelo do Felipe Motta (25/11/2026, Claude Code, branch 3d-visual)
- **Pedido do Jorge:** olhar o HTML do modelo 3D que o Felipe Motta fez e unificar com o que já existe. Ele gostou das barras à direita que ficam verdes conforme a obra avança. Quer um 3D "magnífico", muito visual, que um leigo entenda: "sou uma consultoria falando com uma empresa que não entende do que eu estou fazendo". Também pediu que a IA trate tudo assim daqui em diante; isso foi salvo na memória da IA e no `CONTEXTO.md`.
- **Onde estava o arquivo:** `D17_Modelo_3D_G6_Ceramica_Jacuipe.html`, na pasta do outro trabalho (Gestão de Projetos, Cerâmica, G6), e não na do PCP. A IA leu o arquivo e aproveitou as ideias, não o código: a fábrica de cerâmica tem outros elementos e outras tabelas.
- **O que veio de cada um:**
  - **Lígia:** zonas da tabela 13, altura pelo avanço, contorno do previsto, clique e controle de data.
  - **J17 e J24:** crítica atrasada em vermelho, máquinas do dia, arrastar a vista.
  - **Felipe:** painel lateral com barras que enchem, cores de situação, botões "Hoje" e reproduzir, dica ao passar o mouse, grade no chão.
- **O que a IA fez:** um módulo só, `wwwroot/js/modelo3d.js`, que substitui o `3d-extra.js` e o 3D que ficava dentro do `app.js` (o `app.js` agora só chama o módulo).
  - **Frase-resumo no topo:** "Em 13/11/2026, a obra está 20% pronta. Pelo plano, deveria estar em 36%. O que está segurando a entrega: Edificação principal. Previsão de entrega: 10/05/2027, 14 dias úteis depois do prazo do contrato." Embaixo, uma barra geral com um traço branco marcando o "deveria".
  - **Semáforo de cores**, igual na cena, nas barras e na legenda, com a contagem de áreas em cada cor:
    - verde: pronta;
    - azul: em obra, no ritmo;
    - amarelo: atrasada;
    - vermelho: atrasada e segurando a entrega;
    - cinza: ainda não começou (e nem deveria).
  - **Painel à direita**, no estilo do Felipe: uma barra por área, as mais graves primeiro, com o traço do "deveria". Clicar na linha destaca a área na cena e abre as atividades, cada uma com barra, ícone e "x% pronta · deveria y%".
  - **Etiquetas flutuando sobre cada área** (ícone, nome e %). Nas quadras do pátio, que são faixas compridas lado a lado, as etiquetas ficam espalhadas ao longo do comprimento para não se sobreporem.
  - **Máquinas do dia** em forma de máquina (corpo branco e cabine escura), com uma luz em cima: verde trabalhando, cinza parada, vermelha em manutenção. Passando o mouse aparece o que a máquina fez no dia.
  - **Controles:** "📍 Hoje" e "▶ Ver a obra crescer". A dica de navegação fica escrita embaixo da cena. As regras técnicas ficam em "Detalhes técnicos", fechado por padrão, para o professor.
- **Erros corrigidos no caminho:**
  - as etiquetas das quadras do pátio se amontoavam no centro;
  - as máquinas eram amarelas, a mesma cor de "atrasada", e passaram a ser brancas;
  - a câmera inicial estava longe demais e foi aproximada.
  - Tudo foi conferido por imagem no navegador.
- **Teste:** em 13/11, o painel lista 1 área segurando a entrega (Edificação principal, por causa da A10), 4 atrasadas, 1 no ritmo (Canteiro, 68%) e 5 que ainda não começaram. O clique no Galpão mostrou A08 pronta, A09 atrasada e A10 segurando a entrega. A animação foi de 08/06 até hoje sem erro no console. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J27 — Resto do sistema no mesmo padrão visual, e 3D sem textos sobre as figuras (26/11/2026, Claude Code, branch visual-leigo)
- **Pedido do Jorge** (com um print do 3D): deixar o resto do sistema tão visual quanto o 3D, e tirar o excesso de texto em cima das figuras do 3D.
- **O que a IA fez:**
  - **3D:** as etiquetas fixas sobre as áreas saíram. O nome e o andamento aparecem ao passar o mouse, no painel lateral e numa etiqueta só para a área clicada. A legenda ganhou "passe o mouse ou clique numa área".
  - **"Em resumo" no topo de cada tela** (`wwwroot/js/leigo.js`, arquivo próprio): blocos de semáforo, cada um com um valor grande e uma frase simples. Exemplos:
    - "Cada R$ 1,00 gasto rende R$ 0,91 de obra";
    - "De cada 100 tarefas prometidas, 76 são cumpridas (meta: 80)";
    - "Pior fornecedor: F05 (0% no prazo)";
    - "R$ 189 mil de aluguel de máquina parada".
  - Os KPIs e as tabelas da Lígia continuam embaixo, sem mudança. Em `app.js` entrou uma linha no fim de `desenharTudo()`.
- **Erro corrigido:** a primeira frase do PPC dizia "de cada 10 tarefas, 8 são cumpridas (meta: 8)". O arredondamento de 76% para 8 em 10 fazia parecer que a meta estava atingida, quando 76% está abaixo de 80%. Passou para "de cada 100".
- **Teste:** conferido por imagem (dashboard e 3D) e pelo texto das 7 telas no navegador, sem erro no console. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J28 — Previsão nivelada a 185 pessoas (M3) e semana de campo nos testes (26/11/2026, Claude Code, branch previsao-nivelada)
- **Pedido do Jorge (onda 2, item 1):** uma função nova `previsaoNivelada(M, D, {limite:185})`, com programação serial por menor folga a partir da `previsao()` que já existe. O teste é o S0 do D12, 13/05/2027 (du 260), na data 13/11 com a semana de campo lançada. O dashboard deve mostrar as duas datas.
- **O que a IA fez:**
  - **`tests/boletins.js`:** os boletins do dossiê transcritos (34 linhas de mão de obra, 13 de produção, 25 custos e 6 pacotes), aplicados **só em memória** nos testes. Os controles de 13/11 passaram a ser testados de verdade e **fecham exatos** (42.194,4 HH e R$ 10.055.668,57), o que confirma a transcrição.
  - **`previsaoNivelada` em `calc.js`:** função nova, ao lado da `previsao()` da Lígia, que não foi alterada.
    - As atividades em andamento continuam com a equipe da tabela 07.
    - As não iniciadas entram na ordem de menor folga, no primeiro dia em que a rede permite e em que a equipe cabe no limite durante toda a duração.
    - Contratadas, sem equipe própria, não ocupam o canteiro.
    - Já aceita ajustes de duração e equipe e a remoção de dependências, para os cenários.
  - **Dashboard:** o bloco "Prazo" do "Em resumo" mostra "sem nivelar" e "nivelado a 185 pessoas".
- **Resultado:**
  - com a semana lançada, a previsão sem nivelar já dá du 260, e a nivelada a 185 também: **13/05/2027, igual ao S0 do D12**. O limite de 185 é atingido em alguns dias, mas não empurra a data;
  - com limites menores a data atrasa (120 pessoas → du 263; 90 → du 281), o que mostra que o nivelamento funciona;
  - sem a semana lançada, as duas datas são 10/05/2027 (du 257).
- **Erros da IA no caminho:**
  - uma variável declarada como constante era alterada depois;
  - o texto dos testes foi estragado pelas aspas do terminal e refeito pelo editor;
  - o nome `pior` foi repetido no `leigo.js`, o que travava o "Em resumo" no navegador. Os testes do Node não carregam esse arquivo, e o erro só apareceu no console. **Correção de processo:** a partir de agora, antes de cada merge, a sintaxe de todos os arquivos `wwwroot/js` é checada (`node --check`).
- **Testes novos:** controles de 13/11 com a semana transcrita (2), S0 nivelado = du 260 e respeito ao limite. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J29 — Tela "Cenários" com S0, S1, S2, S3 e o replanejamento da Lívia (26/11/2026, Claude Code, branch simulador-cenarios)
- **Pedido do Jorge (onda 2, item 2):**
  - para cada atividade não concluída: hora extra (0 a 2 h/dia), segunda frente e remover dependência;
  - S0 a S3 e o cenário da Lívia já montados, e editáveis;
  - para cada um: término, atraso, multa, ganho operacional e adm. local recuperados, custo e saldo, numa tabela e num gráfico, com a fonte;
  - testes: S1 a S3 a ±3 du e ±10% do D12.
- **O que a IA fez:**
  - **`cenario()` em `calc.js`:** função nova, com as premissas do D12:
    - a 9ª e a 10ª hora rendem 90%; o custo da hora extra leva o adicional de 60% da tabela 01;
    - a segunda frente produz × 1,8 (perde 10%), custa R$ 1.200 de mobilização por pessoa, R$ 12.000/mês de encarregado e os equipamentos duplicados pela diária da tabela 06;
    - o término sai da `previsaoNivelada` (J28);
    - os benefícios são medidos contra o S0, com multa, ganho operacional e adm. local (R$ 214.000 ÷ 21 du) da tabela 01.
  - **Tela "Cenários"** (`js/cenarios.js`, arquivo próprio):
    - destaque do melhor saldo em linguagem simples;
    - tabela comparativa com a coluna do D12 ao lado, e a fonte de cada número;
    - gráfico de custo × o que volta para a empresa × saldo;
    - editor por atividade, com hora extra, segunda frente, "não esperar por…" e o efeito em du e R$;
    - os cenários editados ficam no navegador, com botão para restaurar o padrão.
- **Resultado (13/11, com a semana de campo, canteiro limitado a 185 pessoas):**

| Cenário | Sistema | D12 | Situação |
|---|---|---|---|
| S1 hora extra | du 245 (22/04/2027), R$ 71,3 mil | du 243, R$ 71 mil | ✅ +2 du, +0,4% |
| S2 segunda frente | du 230 (31/03/2027), R$ 282 mil | du 223, R$ 277 mil | ⚠️ +7 du (ver abaixo) |
| S3 misto | du 231 (01/04/2027), R$ 204,6 mil | du 230, R$ 201 mil | ✅ +1 du, +1,8% |
| Lívia | du 243 (19/04/2027), R$ 47,7 mil | du 243, ~R$ 51 mil | ✅ 0 du, −6,5% |

- **Por que o S2 difere (achado para a defesa):** sem o limite de 185 pessoas, o sistema dá **du 223 = 19/03/2027, exatamente o D12**. Com o limite, a segunda frente nas cinco atividades precisaria de até **300 pessoas** ao mesmo tempo. O nivelamento então segura o comissionamento (A35) por 7 dias, e o término vai para du 230. Ou seja, **o S2 do D12 não cabe no canteiro**. Para valer, ele precisa de menos atividades em paralelo ou de uma licença para passar de 185 pessoas. Os dois casos estão nos testes.
- **Erro da IA:** a primeira versão da tabela mostrava "−6 du" para entrega antes do prazo, o que confunde o leitor leigo. Passou para "6 du antes do prazo".
- **Testes novos:** S1, S3, Lívia e S2 sem limite a ±3 du e ±10% do D12, e o S2 com 185 pessoas terminando depois. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J30 — Relatório gerencial com um botão (26/11/2026, Claude Code, branch relatorio-gerencial)
- **Pedido do Jorge (onda 2, item 3):**
  - um botão "Gerar relatório" que monta, na data escolhida, uma página para imprimir em A4 paisagem, no formato da Parte 3;
  - conclusão e recomendação primeiro; depois prazo, custo, PPC, produtividade, suprimentos, equipamentos, qualidade e segurança; os cenários; pelo menos 6 achados;
  - os números saem do `calc.js`, e a IA só escreve o texto, citando "tabela, filtro";
  - sem IA, a página sai só com as tabelas.
- **O que a IA fez:**
  - **`js/relatorio.js`:**
    - o botão "📄 Gerar relatório" no Dashboard abre uma página com 6 folhas A4 paisagem (CSS de impressão) e o botão "Imprimir / salvar PDF";
    - a conclusão vem primeiro, com a frase do sistema já com os números; depois a recomendação (o cenário de melhor saldo), os 4 KPIs, as seções com tabelas e fonte, os 5 cenários e os **8 achados**;
    - cada achado tem evidência, fonte, causa, impacto em R$ ou du, ação e dono. Todos são calculados pelo sistema: crítica atrasada A10, IDC por fase, causa principal do PPC, RUP da A23, OTD e fretes expressos, máquina parada, retrabalho e segurança.
  - **Edge Function `copiloto`, modo `relatorio`** (versão 6): recebe os números com a fonte de cada bloco e devolve um JSON com a conclusão, a recomendação, um texto por seção e um por achado. A IA é obrigada a pôr "(tabela X, filtro Y)" depois de cada número. Se a IA falhar, a página sai só com as tabelas e um aviso no topo.
- **Erro corrigido:** na primeira versão, quando a IA respondia, o texto dela **substituía** a conclusão do sistema, e o Gemini escreveu uma conclusão vaga, sem números. Agora a frase do sistema (entrega, atraso, multa, avanço, IDP, IDC) vem sempre primeiro, e o texto da IA entra como complemento.
- **Limite:** o painel do app bloqueia janelas novas. No navegador comum, o botão abre a janela no próprio clique (o que os navegadores permitem) e avisa se o bloqueador barrar.
- **Teste:** relatório de 13/11 gerado contra o banco real, com o texto da IA citando as fontes (por exemplo "10/05/2027 (tabelas 03, 04, 07 e 16, filtro: data de status)"), 6 folhas e 8 achados. Conferido por imagem. `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J31 — Auditoria e tela "Histórico" (26/11/2026, Claude Code, branch auditoria)
- **Pedido do Jorge (onda 2, item 4):**
  - `supabase/auditoria.sql`, idempotente, com a tabela `pcp.auditoria` (quando, tabela, operação, lancado_por, id_registro, dados em jsonb) e gatilho de insert/delete em todas as tabelas do `pcp`;
  - leitura liberada para anon, escrita só pelo gatilho;
  - tela "Histórico" com filtro por pessoa e por tabela;
  - aplicar pela MCP do Supabase.
- **O que a IA fez:**
  - **SQL:** `create table if not exists`, RLS só com leitura e o site sem permissão de escrita. A função `pcp.registrar_auditoria()` é `security definer`: só o banco escreve, e ninguém consegue chamar a função pelo site. O gatilho `auditoria_trg` está nas **31 tabelas**. Foi aplicado pela MCP e não apaga nenhuma tabela; o único "drop" é o do gatilho, para poder rodar de novo.
  - A auditoria ficou **fora do Realtime**. Se entrasse, cada lançamento geraria dois avisos de "Novo lançamento".
  - **Tela "Histórico"** (`js/historico.js`):
    - "Em resumo" com quantos lançamentos cada pessoa fez;
    - tabela "quando · quem · lançou/removeu · onde · registro";
    - filtros por pessoa e por tabela.
- **Teste contra o banco real:**
  - uma restrição de teste (RZZA) lançada como "Jorge" e removida apareceu nas duas linhas do Histórico;
  - a tentativa de escrever direto na auditoria pelo site foi **recusada** ("permission denied");
  - as duas linhas desse teste foram apagadas da auditoria por SQL, para o histórico começar limpo.
- **Limite:** a auditoria registra do dia 26/11 em diante. A carga inicial da base (24/11) não aparece nela.
- `node tests/calc.test.js` deu "Tudo certo.".

### Entrada J32 — Testes automáticos no GitHub (26/11/2026, Claude Code, branch ci-testes)
- **Pedido do Jorge (onda 2, item 5):** `.github/workflows/testes.yml` rodando `node tests/calc.test.js` em todo PR e em todo push na `main`, com o selo no README.
- **O que a IA fez:** o workflow roda duas etapas.
  - **Checagem de sintaxe de todos os `wwwroot/js`:** a lição da J28, em que um erro no `leigo.js` passou pelos testes do Node e só apareceu no navegador.
  - **Os testes do motor de cálculo:** números de controle de 06/11 e 13/11, M1, M3, M4, semana de campo transcrita, previsão nivelada e cenários do D12.
  - O selo foi para o topo do README, com uma frase na seção "Testes".
- **Verificação:** o próprio PR deste item rodou o workflow no GitHub. O resultado está no PR e no selo.

### Entrada J33 — Marca Lume Consultoria (26/11/2026, Claude Code, branch marca-lume)
- **Pedido do Jorge (onda 2, item 6):** o nome "Lume Consultoria", um logo simples em SVG feito pela IA (sem imitar marca existente) e os títulos das páginas, sem mexer nos cálculos. Também remover da Vercel o domínio antigo `pcp-vlt.vercel.app`.
- **O que a IA fez:**
  - **Logo `wwwroot/marca/lume.svg`:** um quadrado laranja com um círculo de "luz" sobre três barras subindo (obra e progresso). Desenho geométrico próprio. É o ícone da aba do navegador e o logo do menu e da tela de login.
  - **Textos:** os títulos viraram "Lume Consultoria · PCP do Terminal Baía Norte" e "Entrar · Lume Consultoria"; o menu e o caminho no topo dizem "Lume Consultoria".
  - Só mudaram `index.html` e `login.html`; nenhum cálculo foi tocado. O relatório gerencial (J30) já saía como "Lume Consultoria".
- **Domínio antigo:** ver a entrada J34.
- `node tests/calc.test.js` deu "Tudo certo.", conferido por imagem.

### Entrada J34 — Domínio antigo removido, deploy automático documentado e secrets do Gemini (26/11/2026, Claude Code, branch deploy-automatico)
- **Domínio antigo (onda 2, item 6):** `vercel domains rm pcp-vlt.vercel.app` falhou ("Domain not found"): esse comando só serve para domínios próprios, não para o endereço `.vercel.app` do projeto. A IA usou `vercel alias rm pcp-vlt.vercel.app`, que removeu o endereço; ele passou a responder 404, e `lumeconsultoria.vercel.app` continua com 200. **Cuidado:** a Vercel pode recriar o endereço automático do projeto numa publicação futura. Se voltar, remova em Vercel → Settings → Domains.
- **Deploy automático (item 7):** `docs/deploy-automatico.md` tem os dois caminhos e o texto da mensagem para a Lígia:
  - (1) a Lígia instala o app da Vercel só neste repositório, e o Jorge liga o projeto;
  - (2) um workflow com os segredos `VERCEL_TOKEN`, `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID`, criados pela Lígia.
  - O `deploy.yml` ficou só no documento: se entrasse no repositório sem os segredos, falharia a cada merge.
- **Secrets do Gemini (item 8):** o conector do Supabase que a IA usa **não lê nem grava secrets das Edge Functions**, e a IA nunca pede chave no chat. Por isso a troca fica com o Jorge, pelo painel:
  - criar `GEMINI_API_KEY` com a mesma chave;
  - apagar `ANTHROPIC_API_KEY` e "PCP IA".
  - A função já procura `GEMINI_API_KEY` primeiro (J25), então a troca não derruba o Copiloto.

### Entrada J35 — Relatório: IA mais rápida e citando a fonte certa (26/11/2026, Claude Code, branch relatorio-ia-rapido)
- **Como apareceu:** ao gerar o relatório de 13/11 no site publicado, o texto da IA não veio. Os logs da função mostraram chamadas de **30 a 72 segundos** e uma resposta 502 (JSON cortado). A causa é o "raciocínio" do Gemini 2.5, que gasta tempo e tokens antes de escrever.
- **Correções:**
  1. No modo relatório, o raciocínio do Gemini foi desligado (`thinkingBudget: 0`), porque ali ele só redige números prontos. O tempo caiu para **10 a 16 s**. A Edge Function está na versão 8.
  2. O site tenta uma segunda vez antes de sair só com as tabelas, e a mensagem de espera diz "leva até um minuto".
  3. **Erro novo, causado pela correção 1:** sem o raciocínio, a IA passou a citar o nome do campo do JSON, como "(achados, n 3)", em vez da fonte. A instrução ganhou um exemplo explícito ("PPC de 76% (tabela 21, semanas até 13/11/2026)") e a proibição de usar nomes de campo. Depois disso, as citações saíram certas: "(tabela 21, semanas até 13/11/2026)", "(tabelas 12, 16 e 20, filtro: até a data)".
- **Lição registrada:** cada ajuste na IA foi conferido de novo no site publicado. A correção da velocidade criou outro erro, o das citações, que só apareceu nesse novo teste.

### Entrada J36 — Fechamento da onda 2: R1 a R12 no site publicado, relatório de 13/11 e diferenças em relação ao D12 (26/11/2026, Claude Code)
- **Domínio antigo, de novo:** a publicação seguinte recriou `pcp-vlt.vercel.app` (o aviso da J34 se confirmou). A IA renomeou o projeto na Vercel (`vercel project rename pcp-vlt lumeconsultoria`), mas **isso não resolveu**: a publicação seguinte ainda recriou o endereço, porque `pcp-vlt.vercel.app` continua na lista de domínios do projeto, e a linha de comando não consegue tirá-lo de lá. A IA removeu o alias de novo. **Solução definitiva, pendente com o Jorge:** Vercel → projeto lumeconsultoria → Settings → Domains → remover `pcp-vlt.vercel.app`.
- **R1 a R12 no site publicado** (Chrome, sem login, depois dos PRs #24 a #32):

| Req. | Situação | Evidência |
|---|---|---|
| R1 | ✅ | Em 06/11, 4 de 4 controles CONFERE. Com a semana transcrita, os de 13/11 também fecham nos testes. |
| R2 | ✅ | Tempo real conectado; "Seu nome" com os 6 integrantes; Histórico (auditoria). |
| R3 | ✅ (falta digitar) | RDO do dia e mais 10 telas; tela Semana de campo com B1 a B10; guia de digitação. 0 integrantes lançaram até agora. |
| R4 | ✅ | Avanço por fase e por atividade. |
| R5 | ✅ | VP de R$ 14,75 mi, IDP, IDC, EAC e curva S, com filtro de data. |
| R6 | ✅ | PPC semanal e Pareto (2 gráficos). |
| R7 | ✅ | 5 piores (A23 1,48×…) e 5 melhores, e por encarregado. |
| R8 | ✅ | **Gráfico de efetivo no dashboard** (J23): absenteísmo 5,1%, pico 81 de 185. |
| R9 | ✅ | 12 pedidos em aberto e atrasados; OTD; data-limite. |
| R10 | ✅ | Indicadores por tipo de equipamento. |
| R11 | ✅ | Dashboard com "Em resumo" (6 blocos), alertas, conferência e botão "Gerar relatório". |
| R12 | ✅ | 3D para leigos: frase-resumo, painel de 11 áreas, semáforo, máquinas do dia, girar, aproximar e arrastar. |
| Caderno | ✅ | M1 com 117 du; M3 com 30,8%; M4 por fase. |
| Diferencial | ✅ | Copiloto (Gemini) com fonte; relatório com texto da IA citando "tabela, filtro". |

- **Relatório de 13/11:** gerado com o mesmo código do site e o texto da IA (20 s). Está em `docs/relatorio-comite-13-11-2026.html` e `.pdf` (A4 paisagem, cerca de 10 páginas): conclusão, recomendação (S3 · Misto), 6 seções, 5 cenários e 8 achados.
- **Diferenças em relação ao D12 do grupo:**

| Item | D12 | Sistema | Explicação |
|---|---|---|---|
| S0 (nivelado a 185) | du 260, 13/05/2027 | du 260, 13/05/2027 (com a semana) | ✅ igual. Sem a semana lançada, o sistema mostra du 257 (10/05). |
| S1 hora extra | du 243, R$ 71 mil | du 245, R$ 71,3 mil | ✅ dentro de ±3 du e ±10%. |
| S2 segunda frente | du 223, R$ 277 mil | du 230, R$ 282 mil | ⚠️ O D12 não limitou o canteiro: sem o limite, o sistema dá du 223, igual. Com 185 pessoas, a 2ª frente nas 5 atividades precisaria de até 300 pessoas. |
| S3 misto | du 230, R$ 201 mil | du 231, R$ 204,6 mil | ✅ |
| Lívia | du 243, ~R$ 51 mil | du 243, R$ 47,7 mil | ✅ (−6,5%) |

- **O que falta (para a equipe e para o Jorge):**
  1. digitar a semana de campo pelo guia (pelo menos 3 pessoas, cada uma com o próprio nome). Depois disso o site passa a mostrar 13/05/2027 e os controles de 13/11 em CONFERE;
  2. no Supabase, criar o secret `GEMINI_API_KEY` e apagar `ANTHROPIC_API_KEY` e "PCP IA" (a IA não tem acesso a secrets);
  3. mandar à Lígia a mensagem de `docs/deploy-automatico.md`, se o grupo quiser publicação automática;
  4. decidir na defesa como apresentar o S2: ele não cabe no canteiro de 185 pessoas;
  5. remover `pcp-vlt.vercel.app` em Vercel → Settings → Domains. Até lá, cada publicação recria o endereço antigo.

### Entrada J37 — Onda 3, item 1: boletim por foto (26/11/2026, Claude Code)
- **Prompt do Jorge (onda 3):** "Rode esse prompt abaixo e depois liste essas e as demais correções e etapas necessárias. Eu vou dormir". Regras do Jorge: uma branch e um PR por item, testes e CI antes de cada merge, não alterar funções da Lígia, cada recurso atrás de uma chave em `config.js`, republicar a cada merge, chaves só nos secrets do Supabase.
- **Chaves (PR #35):** `window.RECURSOS` em `config.js` (fotoBoletim, pwa, sino, copilotoFerramentas, voz, modoApresentacao). Atalho para a apresentação: `?recursos=0` desliga tudo e `?recursos=1` religa (fica guardado no navegador).
- **O que a IA fez:**
  - `supabase/assistido-ia.sql`: coluna `assistido_ia boolean not null default false` nas tabelas 15 a 24 (idempotente, sem drop). Aplicada no banco.
  - Edge Function `ler-boletim` (Gemini com imagem, mesmo secret do Copiloto). A resposta é conferida contra o dicionário das tabelas 15 a 24: tabela ou campo desconhecido é descartado, data vira AAAA-MM-DD, número vira número, opção fora da lista fica com confiança 0.
  - `js/foto.js`: botão "📷 Ler boletim por foto" em Lançamentos. Os formulários abrem preenchidos, com os campos duvidosos em **amarelo**. Só grava depois de "Seu nome" e "Gravar". Grava com `lancado_por` = nome e `assistido_ia` = true, por uma função nova `Store.adicionarAssistido`, com o mesmo hash da linha digitada.
  - Em `store.js`, só dois acréscimos: `assistido_ia` na lista de colunas de controle e a função nova. Em `app.js`, um acréscimo: `window.APP` (leitura de T, M e D para os módulos novos).
- **Teste com "fotos" do B2 e do B9** (imagens geradas a partir das tabelas transcritas do dossiê; o B2 sem os 9 equipamentos, que não estão transcritos):

| Boletim | Campos certos | Errados | Linhas lidas | Observação |
|---|---:|---:|---:|---|
| B2 (1ª leitura) | — | — | — | A IA não devolveu JSON válido |
| B2 (depois da correção) | 54 de 56 | 2 | 8 de 8 | Trocou a observação "Hora extra autorizada" da linha A09 para a A23 |
| B9 (1ª leitura) | 173 de 175 | 2 | 25 de 25 | L00345 lido com EAP 1.5.1 e A23 (era 1.3.1 e A09) |
| B9 (2ª leitura) | 125 de 175 | 50 | 25 de 25 | Juntou EAP e atividade na mesma coluna ("1.3.2 A10"); todas as linhas ficaram amarelas |

- **O que a IA errou e como foi corrigido:**
  1. Na 1ª leitura do B2, a resposta não veio em JSON válido. Correção: a função extrai o JSON do texto e tenta de novo sem raciocínio.
  2. O Gemini respondeu 503 (sobrecarregado) e 429 (cota) várias vezes no teste. Correção: modelo reserva `gemini-2.5-flash-lite` (secret opcional `GEMINI_MODEL_RESERVA`).
  3. As horas perdidas vazias travavam a gravação ("obrigatório"). Correção: o campo recebe o mesmo padrão do formulário manual (0), em amarelo.
  4. EAP e atividade juntas na mesma coluna (2ª leitura do B9). Correção na tela: se o valor não existe na lista, mas um pedaço dele existe, usa o pedaço; a EAP, o encarregado, a unidade e a zona vêm da atividade, como no formulário manual. Tudo em amarelo.
- **Lição:** a mesma foto deu 99% de acerto numa leitura e 71% na seguinte. Por isso a revisão humana é obrigatória e o recurso **não** serve para digitar B1 a B10.
- **Teste de gravação:** uma linha do B2 com a data trocada para 20/11 (fora da semana de campo) foi gravada como Jorge, com `assistido_ia` = true (id 461) e apagada em seguida. Com `?recursos=0`, o botão some e o resto de Lançamentos funciona.

### Entrada J38 — Onda 3, item 2: PWA do canteiro (26/11/2026, Claude Code)
- **O que a IA fez (chave `RECURSOS.pwa`):**
  - `manifest.json` com o ícone da Lume (PNG de 192 e 512 px gerados do `marca/lume.svg`), para instalar no celular.
  - `sw.js` (service worker): guarda os arquivos do site e as bibliotecas da CDN (Chart.js, supabase-js, Three.js). Busca na rede primeiro e, sem rede, usa a cópia. O banco nunca passa pelo cache.
  - `js/offline.js`: sem internet, o lançamento vai para uma fila no aparelho (IndexedDB) e aparece o aviso **"pendente de envio (n)"**. Quando a internet volta, a fila sobe sozinha, com o nome de quem lançou. O hash impede duplicar. O site também abre sem internet com a última base vista.
  - O `store.js` não foi alterado: `Store.adicionar`, `adicionarAssistido` e `carregar` são embrulhados por fora. Com a chave desligada, nada disso roda e o service worker é removido.
- **Teste** (local, ligado ao banco real, com a internet simulada como desligada numa aba e outra aba aberta):
  - 2 linhas de mão de obra de 20/11 (fora da semana de campo) lançadas "sem internet" → aviso "pendente de envio (1)" e as 2 linhas na lista "Lançados por este sistema";
  - internet de volta → fila zerada, as 2 linhas no banco (ids 462 e 463, `lancado_por` = Jorge, `origem` = TELA), aviso "Novo lançamento de Jorge" na outra aba (tempo real). Linhas apagadas depois.
  - Com `?recursos=0`: sem service worker, sem manifest e o resto do site normal.
- **O que a IA não previu:** a fila fica no aparelho, e não na aba. A 1ª linha foi enviada pela **outra aba** (que estava com internet) logo que entrou na fila. O comportamento está certo (é o mesmo aparelho) e o hash impede o envio duplicado, mas o teste mostrou "pendente (1)" em vez de "(2)". Ficou anotado aqui.
- **Limite honesto:** a internet foi simulada no navegador (navigator.onLine e fetch). Falta o teste no celular de verdade, em modo avião (fica com o Jorge).

### Entrada J39 — Onda 3, item 3: alertas automáticos (boletim diário + sino) (26/11/2026, Claude Code)
- **O que a IA fez (chave `RECURSOS.sino`):**
  - `supabase/boletim-diario.sql` (idempotente, sem drop): tabela `pcp.boletim_diario` (data única, `dados_ate`, `resumo` jsonb, `texto`, `email_enviado`), leitura para anon, escrita só da função. Ativa `pg_cron` e `pg_net` (não estavam ligadas no projeto) e agenda `pcp-boletim-diario` em `0 10 * * 1-5` (7h de Brasília, dias úteis).
  - Edge Function `boletim-diario`: lê as 30 tabelas com a service_role (variável padrão do servidor, nunca no site nem no repositório) e monta o boletim com o **calc.js do site publicado** (baixado de `lumeconsultoria.vercel.app/js/calc.js` a cada execução; reserva: GitHub). Nenhuma fórmula foi reescrita nem copiada. A montagem do texto fica em `boletim.js`, sem IA.
  - Conteúdo: pedidos vencidos e que vencem em 7 dias, PPC da última semana, dias com efetivo acima de 185, preventivas vencidas e controles do dossiê que não batem.
  - E-mail: só com os secrets `RESEND_API_KEY` e `RESEND_TO`. Sem eles, a função responde "e-mail não configurado", sem erro. No máximo um e-mail por dia.
  - `js/sino.js`: sino 🔔 no topo, com número vermelho (pontos de atenção), o boletim de hoje em blocos, o histórico por dia e o botão "Gerar agora".
- **Teste:**
  - função chamada à mão → `ok`, boletim de 26/11 com dados até 06/11: 3 pedidos vencidos (PC0076, PC0052, PC0061), 10 vencendo em 7 dias, PPC da S45 em 75% (meta 80%), pico de 81 pessoas, nenhuma preventiva vencida, controles conferem;
  - o mesmo resultado no teste local (Node, mesmo calc.js);
  - chamada pelo `pg_net`, como o cron fará → resposta 200;
  - sino com "4" e o boletim; com `?recursos=0` o sino some.
- **O que a IA errou e como foi corrigido:** a 1ª chamada deu "permission denied for table boletim_diario". A IA tinha liberado leitura para anon e esquecido a escrita da service_role. Correção: `grant select, insert, update ... to service_role`, registrado no mesmo .sql.
- **Decisões da IA para o Jorge revisar:**
  - "dados até" é o último dia com RDO lançado. Por isso hoje o boletim fala de 06/11: a semana de campo ainda não foi digitada.
  - O agendamento roda mesmo com o sino desligado. Ele só grava na tabela do boletim. Para parar: `select cron.unschedule('pcp-boletim-diario');`.

### Entrada J40 — Onda 3, item 4: Copiloto com ferramentas e microfone (26/11/2026, Claude Code)
- **O que a IA fez (chaves `RECURSOS.copilotoFerramentas` e `RECURSOS.voz`):**
  - `supabase/functions/copiloto/ferramentas.js`: 6 ferramentas **somente leitura**: `pedidos_atrasados(fornecedor?)`, `rup_por_encarregado()`, `ppc_semana(semana)`, `evm_fase(data)`, `equipamento_tipo(tipo, data)` e `zona_avanco(zona, data)`. Cada uma chama o calc.js do site publicado e devolve os dados com "fonte: tabela, filtro". Nunca há SQL livre: o modelo só escolhe a ferramenta e os parâmetros.
  - Edge Function `copiloto` (v10): novo modo "ferramentas" (function calling do Gemini, até 5 voltas). A base é lida com a service_role e guardada por 60 s. Se o Gemini principal estiver sem cota ou sobrecarregado, usa o `gemini-2.5-flash-lite`. Se as ferramentas falharem, a pergunta volta ao modo de antes (resumo). O limite de 10 perguntas por minuto continua.
  - `js/copiloto.js`: com a chave ligada, manda `modo: "ferramentas"` e a data escolhida, mostra "consultou: <ferramentas>" na fonte e traz 3 exemplos novos. Microfone 🎤 (Web Speech API, pt-BR) só aparece se o navegador suportar.
- **Teste das 8 perguntas** (data de status 13/11; respostas conferidas com o calc.js no Node):

| Pergunta | Resposta do Copiloto | Ferramenta / fonte | Confere? |
|---|---|---|---|
| Término previsto | 10/05/2027 | resumo | ✅ (sem a semana de campo) |
| IDC por fase | 0,97 · 0,84 · 0,99 · – · 0,85 · 0,98 · – | resumo | ✅ |
| Pior fornecedor | F05 Coberturas Nordeste, OTD 0% (4 de 4 fora do prazo) | resumo, bloco de fornecedores | ✅ |
| PPC da S45 | 75% | `ppc_semana` · tabela 21, semana 2026-S45 | ✅ |
| OEE do PT03 | 55,4% | resumo | ✅ (0,679 × 0,819 × 0,996) |
| Pedidos atrasados do F03 *(nova)* | PC0076, PC0052, PC0061, PC0081 e PC0063, com os dias de atraso | `pedidos_atrasados` · tabelas 18 e 19, fornecedor F03 | ✅ (5 pedidos) |
| Pior RUP por encarregado *(nova)* | Amaro Sodré, 1,477× | `rup_por_encarregado` · tabelas 15 e 16 × 03 | ✅ |
| Avanço da zona GALPAO *(nova)* | 18,5% real × 38,7% previsto | `zona_avanco` · tabelas 13, 03 e 16 | ✅ |

- **O que a IA errou e como foi corrigido:**
  1. Na 1ª versão, as respostas que vinham do resumo ficavam com a fonte genérica ("resumo do sistema"). Correção (v10): a IA pede a linha "Fonte:" do bloco usado e o servidor a aproveita. O `gemini-2.5-flash` obedece. O reserva (`flash-lite`) às vezes ignora, e aí fica a fonte genérica.
  2. A maioria das respostas saiu do modelo reserva, porque o principal estava sem cota (429) depois dos testes da noite. **Isso é um risco para o dia 30**: a cota gratuita do Gemini é por minuto e por dia, e o Copiloto, a leitura de foto e o relatório usam a mesma chave.
- **Microfone:** o botão aparece no Edge/Chrome. Não foi testado com voz de verdade (a IA não tem microfone); fica para o Jorge testar.

### Entrada J41 — Onda 3, item 5: modo apresentação e ensaio (26/11/2026, Claude Code)
- **O que a IA fez (chave `RECURSOS.modoApresentacao`):** `js/apresentacao.js` põe o botão 🎬 no topo, com um roteiro guiado dos 4 minutos ao vivo:
  - (a) Seu nome;
  - (b) RDO do dia;
  - (c) Gravar;
  - (d) painel e 3D mudando;
  - (e) conferência dos controles;
  - (f) remover lançamento de teste.

  Cada passo leva à tela certa e destaca o campo com uma borda laranja piscando.
- **Ensaio 🧪:** lança 1 linha de mão de obra (A09, MON, 8 HH) e 1 de produção (0,01, observação "ENSAIO — remover") na data de status, mostra o painel recalculado e remove as duas pelo hash.
- **Teste:**
  - ensaio no banco real: 38.667,4 HH → 38.675,4 (+8) → removido → 38.667,4 ✅ "base igual à de antes";
  - passo f): uma linha de teste de 20/11 lançada como Jorge foi removida ("1 lançamento removido");
  - depois do teste, 0 linhas `origem = TELA` nas tabelas 15 e 16;
  - com `?recursos=0`, o 🎬 some.
- **O que a IA corrigiu antes de mesclar:** na 1ª versão, o passo f) apagava tudo o que a pessoa lançou desde que **abriu o site**. Se alguém digitasse a semana de campo e depois usasse o roteiro na mesma aba, apagaria a semana. Correção: conta só a partir da hora em que o 🎬 foi aberto pela 1ª vez, mostra quantas linhas vai apagar e pede confirmação. Só apaga `origem = TELA` com o nome escolhido.
- **Como usar no dia 30:** antes de começar, escolha "Seu nome" e abra o 🎬. No fim, passo f). Se algo falhar ao vivo: `?recursos=0` e siga pelas telas normais.

### Entrada J42 — Fechamento da onda 3: R1 a R12 com os recursos ligados e desligados (26/11/2026, Claude Code)
- **PRs da onda 3:** #35 (chaves), #36 (foto), #37 (PWA), #38 (alertas), #39 (Copiloto com ferramentas) e #40 (modo apresentação). Todos com `node tests/calc.test.js` "Tudo certo." e o CI verde **antes** do merge. Desde o #37, o script de merge espera o CI terminar; no #35 e no #36 o CI passou logo depois do merge (a IA corrigiu o script).
- **R1 a R12 no site publicado** (Chrome, sem login, data de status 13/11):

| Req. | Ligados (`?recursos=1`) | Desligados (`?recursos=0`) |
|---|---|---|
| R1 | ✅ 4 de 4 CONFERE em 06/11 | ✅ igual |
| R2 | ✅ 6 nomes; Histórico com 12 registros | ✅ igual |
| R3 | ✅ 10 telas + RDO do dia | ✅ igual |
| R4 | ✅ 8 linhas por fase | ✅ igual |
| R5 | ✅ VP R$ 14,75 mi; curva S | ✅ igual |
| R6 | ✅ PPC e Pareto | ✅ igual |
| R7 | ✅ RUP (16 linhas) | ✅ igual |
| R8 | ✅ efetivo na tela e no dashboard | ✅ igual |
| R9 | ✅ 39 linhas de pedidos, 33 de data-limite | ✅ igual |
| R10 | ✅ equipamentos por tipo | ✅ igual |
| R11 | ✅ 27 KPIs e 15 alertas | ✅ igual |
| R12 | ✅ 3D com a frase "Em 13/11/2026, a obra está 20% pronta…" | ✅ igual |
| Onda 3 | 📷 foto, 🔔 sino (4), 🎬 roteiro, 🎤 microfone, 8 exemplos, PWA (manifest + service worker) | todos somem: 5 exemplos, sem service worker |

- **Achado do teste "desligado":** a pergunta ao Copiloto voltou "O Gemini está limitando as chamadas (cota)". Com a chave desligada, o Copiloto usa o modo antigo, que **não** tem o modelo reserva. A cota gratuita do dia foi gasta nos testes desta noite.
- **Histórico (auditoria):** as linhas de teste desta noite aparecem como "Jorge lançou / removeu" (foto, offline, ensaio). Foram todas apagadas, e a base tem 0 linhas `origem = TELA`. O registro fica, porque a auditoria não se apaga pela tela.

### Entrada J43 — Redesign profissional publicado (PR #43) (28/11/2026, Claude Code)
- **Pedido do Jorge (27/11):** deixar o sistema com cara de software profissional, e não de trabalho de faculdade (excesso de texto, emojis, rótulos de banco de dados). A IA escreveu um prompt de redesign com a descrição do sistema, a pasta e o que não podia mudar (`prompt-redesign-lume.md`). O Jorge usou esse prompt no Claude Design.
- **O que o redesign trouxe:**
  - tema claro corporativo (`lume-ds.css`) e ícones Lucide no lugar dos emojis;
  - nomes de mercado no menu: Visão geral, Apontamentos, Auditoria, Obra em 3D, Simulações de prazo;
  - 6 indicadores principais no topo, e os outros em "Mais indicadores";
  - `js/ui.js` com os componentes de interface.
  - Não tocou em `calc.js`, `store.js` nem `forms.js`.
- **Histórico:** o PR #42 foi mesclado em 27/11 e revertido no mesmo dia, porque faltava a aprovação da Luma. O redesign voltou no PR #43 (CI verde). Em 28/11, o Jorge mandou mesclar e publicar ("Sim, publique").
- **Teste no site publicado** (Chrome, banco na nuvem, data de status 13/11):

| Req. | Recursos ligados | Recursos desligados |
|---|---|---|
| R1 | ✅ 4 de 4 "confere" em 06/11 | ✅ |
| R2 | ✅ 6 nomes; Auditoria com 12 registros | ✅ |
| R3 | ✅ 10 telas + RDO do dia | ✅ |
| R4 a R10 | ✅ 8 fases, curva S, PPC e Pareto, RUP (16), efetivo, 39 pedidos, 23 tipos de equipamento | ✅ iguais |
| R11 | ✅ 29 KPIs e 15 alertas | ✅ |
| R12 | ✅ 3D: "Em 13/11/2026, a obra está 20% pronta…" | ✅ |
| Onda 3 | 📷 foto, 🔔 sino, 🎬 roteiro e Copiloto aparecem | somem (só fica o Copiloto) |

- `node tests/calc.test.js`: "Tudo certo.". Nenhum número mudou em relação à J42.

### Entrada J44 — Entrada por nome de usuário, botão do menu e nome "Lume Consultoria" (29/11/2026, Claude Code)
- **Pedido do Jorge:** "E-mail do grupo? Coloque pra entrar com o nome de usuário. [...] o botão de abrir e fechar as abas laterais está bugado. Ele some quando fecha as abas. [...] O nome do site eu quero que seja Lume Consultoria."
- **O que a IA fez:**
  - **`login.html` refeito** no visual do redesign: à esquerda, a marca e três frases de valor; à direita, "Usuário" (o primeiro nome, aceita com ou sem acento e maiúscula). Ao entrar, o nome vira o "Seu nome" dos lançamentos (`lancado_por`). Também tem "Entrar só para consultar" (visitante, que não grava). Saiu o e-mail, a senha e o "Esqueceu a senha?".
  - **Decisão honesta:** o sistema não tem senha por pessoa (desde a J8 o acesso é livre e a proteção fica no banco: sem login do Supabase, só se lança ou apaga linha da tela). Uma senha conferida só no navegador seria enfeite, então a IA não pôs.
  - `js/entrada.js` + chave `RECURSOS.telaLogin`: sem usuário escolhido, o site abre a tela de entrada. Com a chave desligada (ou `?recursos=0`), abre direto, como antes. Ao voltar para a tela de entrada (botão Sair), o usuário anterior é esquecido.
  - **Botão do menu lateral:** com o menu recolhido (64 px), o logo (28 px), o botão (32 px) e os espaçamentos passavam da largura e o botão de reabrir sumia. Correção: recolhido, o logo some e o botão fica centralizado (`lume-ds.css`).
  - **Nome:** a aba do navegador, o menu e o app instalado agora mostram "Lume Consultoria" (o menu mostra "Terminal Baía Norte" embaixo).
- **Teste (local):**
  - sem usuário → tela de entrada;
  - "xyz" → "Usuário não encontrado";
  - "Ligia" → entra como **Lígia**, e o "Seu nome" vem preenchido;
  - o menu recolhe e reabre pelo botão, que continua visível;
  - com `?recursos=0`, abre direto;
  - `node tests/calc.test.js`: "Tudo certo.".
- **Pergunta do Jorge sobre tirar ".vercel.app" do endereço:** só com domínio próprio (ex.: `lumeconsultoria.com.br`, comprado no registro.br, cerca de R$ 40 por ano). Depois é só ligar o domínio no painel da Vercel. Sem domínio comprado, não dá. A decisão de gasto é do Jorge.

### Entrada J45 — 3D rodada 1: terminal reconhecível, vistas, contêineres e tour (29/11/2026, Claude Code)
- **Pedido do Jorge:** o 3D "parece gráfico de barras"; um leigo deve entender em 5 segundos que é um terminal de contêineres em obra. Manter o significado (cor = situação, altura ou preenchimento = avanço real, contorno = previsto, clique = atividades). Sem trocar a r128, sem .glb, tudo atrás de `RECURSOS.visual3D`, um commit por item na branch `3d-rodada-1`.
- **O que a IA fez:**
  - Criou `js/modelo3d-visual.js`, que só entra com a chave ligada e substitui o `MODELO3D` com a mesma interface. O `modelo3d.js` e o `app.js` não mudaram. Primeiro commit = o 3D de antes, com "ganchos"; cada item é um bloco no fim do arquivo.
  - Itens 1 a 7, um commit cada: enquadramento e vistas com voo; sombras, céu e névoa; transição suave; pátio e quadras por asfalto crescendo + linha do previsto; contêineres (InstancedMesh); rótulos sem sobreposição e coluna lateral; Tour de ~40 s.
  - Extra, pensando na apresentação: atalho `?3d=0` / `?3d=1`, que desliga só o 3D novo, sem publicar de novo.
- **O que a IA errou e como foi corrigido:**
  - **Rótulos:** a prioridade por tamanho de área escondia o "Galpão" atrás do "Pátio". Correção: ordem fixa (Galpão, Cheios, Pátio, Vazios, Gates…).
  - **Tour:** a primeira versão dizia "140 dos 1.365 contêineres previstos". Esse total vinha do desenho das pilhas, não de dado do projeto: seria um número inventado na apresentação. Correção: a frase usa o avanço real e o previsto de cada quadra, lidos do sistema. Os contêineres na cena estão documentados como ilustrativos.
  - **Vista Gates:** o primeiro ângulo mostrava as quadras de lado e cortadas. Correção: ângulo pelo sudeste.
  - **Barra de controles:** com o botão Tour, a barra quebrava em duas linhas em 1366 px. Correção: largura mínima menor para o controle de data.
  - **Grade de 20 m:** sobre o terreno claro, ela voltava a dar cara de gráfico. A IA tirou a grade; a escala agora vem dos contêineres e da via.
  - **Parar o tour:** a cena ficava na semana em que parou. Correção: parar volta para Hoje.
- **Teste (local, 1366 × 768):**
  - as 4 vistas voam e enquadram;
  - clique no Galpão abre as 14 atividades e destaca o rótulo;
  - o tour roda até o fim (~42 s), com frases de 01/06 a 13/11 e o final "20% pronta, plano 36%, término 10/05/2027, 14 dias úteis depois do contrato";
  - o botão para e volta a Hoje;
  - sem erros no console;
  - com `?recursos=0` e com `?3d=0` volta o 3D anterior (sem vistas, tour nem coluna);
  - `node tests/calc.test.js`: "Tudo certo.".
  - O FPS não dá para medir no navegador interno (fica oculto e é limitado), então foi medido no site publicado, no Chrome do notebook do Jorge (1536 × 674): **61 quadros/s parado e 60 durante o tour**. Os prints das vistas Geral e Pátio e do fim do tour foram conferidos no site publicado.
- **Domínio antigo:** `pcp-vlt.vercel.app` foi removido pelo painel da Vercel (projeto → menu lateral → Domains → ⋯ → Disconnect Domain) e responde 404. A M8 está feita.

### Entrada J46 — 3D rodada 2: menos texto, mais imagem (29/11/2026, Claude Code)
- **Pedido do Jorge:** "tem muito texto, muita coisa [...] quero informação visual [...] dar isso aqui para uma criança na rua e ela entender".
- **O que a IA fez** (mesma chave `visual3D`, um commit por item):
  - **Item 8:** a legenda de 11 linhas virou uma fileira de bolinhas de cor com uma palavra cada, sobre a cena. A lista de áreas começa fechada (o navegador lembra se a pessoa abrir). A dica de navegação some depois de 6 s.
  - **Item 9:** cada rótulo de texto virou um anel de progresso. O miolo tem a cor da situação, o arco branco é o que está pronto e um tracinho escuro marca onde deveria estar. O nome só aparece ao passar o mouse ou clicar. Áreas sem obra ficam sem anel.
  - **Item 10:** a frase do topo virou três cartões: "% pronta" com barra, "data de entrega" com os dias de atraso e "o que está atrasando a entrega".
  - **Item 11:**
    - o galpão deixou de ser uma placa transparente com as subáreas vermelhas por cima: agora é um prédio sólido;
    - os prédios têm a altura exagerada 2,5×, só para a leitura visual (10 m num terreno de 472 m quase não apareciam);
    - um "fantasma" branco mostra o tamanho que deveriam ter;
    - as máquinas ficam no topo do prédio.
- **O que a IA errou e como foi corrigido:**
  - **Anéis:** na primeira versão, o miolo era escuro, e todo anel com 0% parecia igual. Correção: o miolo leva a cor da situação.
  - **Layout dos anéis:** o `display:block` posto pelo laço de etiquetas desmontava o anel. Correção: o conteúdo foi para um bloco interno.
- **Teste (local, 1536 × 860):** as vistas Geral e Galpão estão limpas, sem erros no console; `node tests/calc.test.js`: "Tudo certo.".

### Entrada J47 — Diário em .md no Drive e reserva do Copiloto (01/12/2026, Claude Code)
- **Pedido do Jorge:** retomar o projeto pelas correções pendentes. O grupo avisou que o diário de prompts precisa ser em Markdown: o do Jorge estava no Drive como Google Docs, e os outros (Caíque, Lívia) são `.md`.
- **O que a IA fez:**
  - Gerou `diario_de_prompts_G4_Jorge.md` no mesmo modelo do diário do Caíque: cabeçalho com disciplina, grupo, período e escopo; as entradas J1 a J47; e a tabela de conferências obrigatórias, com caminho crítico, valor agregado de 16/10, OEE do PT03 e controles de 06/11.
  - Enviou o arquivo para a pasta do grupo no Drive como arquivo de texto Markdown, sem converter para Google Docs. Antes de subir, conferiu que o texto não tem nenhuma chave de API (só os prefixos citados nas entradas J21 e J25).
  - O Google Docs antigo (que parou na J11) não foi apagado: a decisão fica com o Jorge.
  - **Copiloto:** a pendência anotada na onda 3 era que, no modo resumo (o usado quando as ferramentas estão desligadas, e também no relatório), não havia modelo reserva. Com cota esgotada (429) ou sobrecarga (500/503), o Copiloto falhava. Agora esse modo também tenta o `gemini-2.5-flash-lite`, como o modo ferramentas já fazia. A função foi publicada como versão 14 no Supabase.
  - O retrato do sistema no projeto.md estava desatualizado: ainda dizia "pcp-vlt também funciona", "0 linhas lançadas" e o 3D antigo. Foi corrigido.
- **Teste:** uma pergunta à função publicada voltou "Avanço físico real: 20%; previsto: 36%", com fonte, pelo `gemini-2.5-flash`. Não deu para forçar um 429 para ver o reserva entrar; a regra é a mesma do modo ferramentas, que já foi testada na J40.
- **Banco em 01/12:** só 5 linhas lançadas pela tela (Lígia). A semana de campo B1 a B10 continua por digitar, e o controle de 13/11 ainda não confere.

### Entrada J48 — Gráficos e cards interativos (01/12/2026, Claude Code)
- **Pedido do Jorge:**
  - Curva S com interatividade ao passar o mouse, "igual tem no que fizemos no projeto de gestão de projetos cerâmica";
  - interatividade nos cards e nas telas;
  - pesquisa de mercado (apps de PCP, bibliotecas, IA) para dar um "up" no app.
  - Também: o diário precisa mostrar o uso racional da IA.
- **O que a IA fez:**
  - Abriu o projeto da cerâmica (`CurvaS.tsx`, Recharts). Lá, a dica aparece em qualquer ponto da semana, com todas as séries em R$, e há uma linha na data de referência. O nosso gráfico (Chart.js) estava no modo "nearest + intersect": com as linhas sem pontos, quase nunca acertava.
  - Criou `js/interativo.js` atrás da chave `RECURSOS.interativo`, sem mexer no `app.js` nem no `calc.js`:
    - **todos os gráficos:** dica no modo "index" (todas as séries da semana) e linha vertical guia;
    - **Curva S:** título "Semana até …", valores em R$ mi, IDP e IDC da semana com a leitura (atrasado ou no prazo, acima ou dentro do custo) e a linha tracejada da data de status;
    - **cards:** ao clicar (ou com Enter no teclado), abre um painel lateral com o valor, a explicação, "como é calculado", a evolução semana a semana (também com dica) e o botão que leva à tela do assunto. "Pedidos atrasados" mostra a lista dos casos.
  - Pesquisa de mercado (ALICE, nPlan, Prevision/Sienge, Doxel, bibliotecas de Gantt): as opções foram apresentadas ao Jorge para escolher a próxima rodada.
  - Acrescentou a seção "Como eu usei a IA" no início das entradas do Jorge e regerou o `.md` do Drive.
- **O que a IA errou e como foi corrigido:**
  - **Datas do painel:** a expressão que converte as datas perdeu as barras invertidas ao ser escrita pelo terminal, e o gráfico mostrava "2026-04-27". Correção: edição direta do arquivo.
  - **Painel atrás do topo do site:** o painel abria atrás da barra superior (z-index 60 contra 90), e o valor ficava longe do texto por uma margem herdada do card. Correção: z-index 200 e margem zerada.
  - **Teste com versão antiga:** o primeiro teste rodou a versão antiga do arquivo, guardada pelo service worker (cache do PWA). Correção: limpar o cache antes de testar e subir a versão do cache para `lume-pcp-v7`.
- **Teste (local, 1536 × 860):**
  - dica da Curva S em 21/09: VP R$ 7,08 mi · VA R$ 3,22 mi · CR R$ 3,56 mi · IDP 0,46 · IDC 0,91;
  - os 12 cards da Visão geral abrem o painel certo;
  - sem erros no console;
  - com `?recursos=0`, os gráficos voltam ao comportamento anterior e os cards não abrem painel;
  - `node tests/calc.test.js`: "Tudo certo.".

### Entrada J49 — Onda 4: Simulações para leigos, chance de prazo, Cronograma, quadro de restrições e relatório da semana (01/12/2026, Claude Code)
- **Pedido do Jorge:**
  - "Deixe essa tela [Simulações de prazo] mais simples e intuitiva. [...] nós somos engenheiros e gerentes da Lume Consultoria e quem vai receber a informação são leigos";
  - implementar os recursos 1, 2, 4, 5 e 6 da pesquisa de mercado.
- **O que a IA fez** (um PR por item, cada um com chave em `config.js`):
  - **#51 `cenariosSimples`:** recomendação, comparação e término de cada cenário; a tela técnica fica em "Ver detalhes".
  - **#52 `risco`:** Monte Carlo com 2.000 sorteios, com a variação das durações calibrada pelas 8 tarefas já concluídas (89% a 123% do plano). Em 13/11: **0%** de chance de cumprir o contrato seguindo como está, contra **99%** com o S3 (data provável 09/04/2027). A tela nunca mostra 100% ou 0% sem ser literalmente todas ou nenhuma simulação.
  - **#53 `gantt`:** tela nova "Cronograma", com o planejado × o previsto, o caminho crítico em vermelho, as linhas de hoje e do contrato, filtros e dica.
  - **#54 `quadroRestricoes`:** quadro Last Planner. Arrastar para "Resolvidas" grava uma linha nova na tabela 22, em nome de quem entrou. Testado sem gravar no banco.
  - **#55 `relatorioSemanal`:** boletim A4 de uma página com o que mudou na semana, a Curva S e o PPC em imagem; aviso semanal no Visão geral.
  - O item 6 (Copiloto que sugere ação) ficou para depois: o Jorge interrompeu para corrigir o visual.
- **O que a IA errou e como foi corrigido:**
  - **Visual infantil:** a primeira versão da tela simples tinha emojis, barras grossas em degradê e cartões coloridos. O Jorge: "tá com muito cara de infantil [...] de apresentação de escola. Eu quero algo profissional. Use o mesmo design utilizado no projeto Cerâmica."
    - A IA abriu o design system da Cerâmica (`tokens.css`, `estilo.css` e a página `Cenarios.tsx`): IBM Plex; laranja só para marca; vermelho só para crítico; KPI compacto (rótulo de 12 px, valor de 22 a 24 px); seção com cabeçalho e linha; tabela densa de 36 px com números alinhados à direita; selos pequenos com ponto.
    - Refez a tela no mesmo esquema: frase-resposta, faixa de KPIs, seção "Comparação" (tabela) e "Término de cada cenário" (barras finas de 10 px, com a linha do contrato), e a chance de prazo como seção com dois KPIs e um histograma sóbrio. Sem emojis.
  - **Chance de prazo:** a primeira faixa (de 15% menos a 60% mais) era uma premissa genérica. Foi trocada pela variação real das tarefas concluídas desta obra.
  - **Chance de prazo exibida:** o 99,5% aparecia como "100%". Correção: limite em 99% quando não são todas as simulações.
  - **Corrida até a entrega:** a data da última barra saía da tela. Esse visual foi substituído no redesign.

### Entrada J50 — Visual da Cerâmica em todas as telas e Copiloto que sugere ação (02/12/2026, Claude Code)
- **Pedido do Jorge:** levar o visual do projeto Cerâmica para as outras telas, com prioridade máxima, e terminar o Copiloto que sugere ação.
- **O que a IA fez:**
  - **PR #57, chave `visualCeramica`:** `lume-ceramica.css` + `js/visual-ceramica.js`. Os tokens da Cerâmica valem em todas as telas e na entrada, no claro e no escuro. O Cronograma, o quadro de restrições, o relatório da semana e o 3D seguem a mesma paleta.
  - **Chave `copilotoAcoes`:** `js/sugestoes.js` testa hora extra e segunda equipe em cada tarefa que falta, com o `cenario()` e as premissas do D12. Mostra as três melhores ações e procura a melhor combinação. Aparece em Simulações de prazo e no Copiloto, com conta local, e vai no resumo enviado à IA.
  - **Resultado em 13/11:** a melhor combinação encontrada entrega em 23/03/2027, custa R$ 195.597 e tem saldo de R$ 1.953.899, com pico de 185 pessoas. O S3 do D12 entrega em 31/03/2027, com saldo de R$ 1.670.650. A busca é heurística, então a tela não a chama de ótima. Ela combina hora extra e segunda equipe na mesma tarefa, o que nenhum cenário do D12 faz: o grupo precisa validar antes de recomendar.
- **O que a IA errou e como foi corrigido:**
  - **Sugestão sem sentido de engenharia:** o primeiro teste sugeria segunda equipe na A37 (vistorias e AVCB) e na A38 (partida assistida), e a IA chegou a citar a A38 ao Jorge. As duas têm duração FIXA na tabela 03: mais gente não as encurta. Agora ficam de fora.
  - **Busca presa:** partindo só do zero, a busca parava em R$ 1,55 mi, pior que o S3. Agora parte também dos cenários prontos.
  - **Pareto:** as barras de "Motivos de não cumprir" usavam o eixo de 0 a 100% e quase sumiam. Era um erro antigo, corrigido por plugin, sem mexer no `app.js`.
  - **3D:** a primeira cor clara do terreno estourava para branco; foi escurecida.
  - **Histograma da chance de prazo:** a linha do contrato caía no meio de uma semana, e parte das simulações dentro do prazo aparecia depois dela (visto no site, já com a semana de campo digitada). As semanas agora são contadas a partir do contrato.
- **Teste:** Visão geral, Avanço, Planejamento, Cronograma, Suprimentos, Simulações, 3D, Boletins, Apontamentos e entrada no tema claro; Visão geral e Planejamento também no escuro; sem erros no console; `node tests/calc.test.js`: "Tudo certo.".

### Entrada J51 — Curva S legível (02/12/2026, Claude Code)
- **Pedido do Jorge:** a dica do mouse não pode tampar a Curva S, e a escala deve ser encurtada para a curva aparecer melhor.
- **O que a IA fez:** os valores da semana (planejado, agregado, custo real, IDP e IDC) foram para uma faixa fixa acima do gráfico. A curva abre até a data de status mais duas semanas, com o eixo em cerca de R$ 16 mi em vez de R$ 45 mi. O botão "Obra inteira" mostra a curva completa.
- **O que a IA errou e como foi corrigido:**
  - no tema escuro, o rodapé da dica saía branco sobre fundo claro, na Curva S e no Cronograma (erro da J48, visto pelo Jorge no print): agora segue a cor do texto da dica;
  - uma regra antiga limitava todo gráfico a 220 px e deixava espaço vazio no cartão: foi anulada;
  - a legenda cortava "Custo real" quando a fonte chegava depois do desenho: os gráficos se medem de novo quando a fonte carrega.
- **Teste (local):** claro e escuro, "Até hoje" e "Obra inteira", semana passada e futura, card de indicador; sem erros no console; `node tests/calc.test.js`: "Tudo certo.".

// Configuração do sistema (sem segredos). As chaves do Supabase vêm de env.js.
window.CFG = {
  SUPABASE_URL: (window.ENV || {}).SUPABASE_URL || "",
  SUPABASE_KEY: (window.ENV || {}).SUPABASE_KEY || "",
  SUPABASE_SCHEMA: "pcp",           // schema próprio dentro do projeto Supabase compartilhado (public = LifeOS, ceramica = ENGN62)
  DATA_STATUS: "2026-11-13",          // data de status do trabalho (fim da semana de campo)
  // Números de controle do dossiê (seção 5), por data de status. Custo = custo direto (sem a categoria INDIRETO).
  CONTROLE: {
    "2026-11-06": { linhasMdo: 459, hh: 38667.4, custo: 9107934.43, pedidos: 112 },
    "2026-11-13": { hh: 42194.4, custo: 10055668.57 }
  },
  // Parâmetros da regra de data-limite de pedido (D12): margem de segurança em dias úteis
  MARGEM_DU: 5, MARGEM_F03_DU: 10, ALERTA_DU: 10,
  // Modo demonstração para visitantes públicos (05/12/2026, js/demo.js): true = os lançamentos ficam só na aba do navegador e nada é gravado no banco.
  // false = volta a gravar no banco (exige também desfazer o item 1 de supabase/migrations/20261205_modo_publico.sql).
  MODO_DEMO: true
};

// Onda 3 (26/11/2026): cada recurso novo tem uma chave. false = o recurso some da tela e o sistema volta a ser o das ondas 1 e 2.
// Atalho para a apresentação, sem editar arquivo: abra o site com ?recursos=0 (desliga todos) ou ?recursos=1 (volta ao que está aqui).
// A escolha fica guardada neste navegador até usar o outro atalho.
window.RECURSOS = {
  fotoBoletim: true,        // botão "Ler boletim por foto" em Lançamentos (Edge Function ler-boletim)
  pwa: true,                // instalar no celular + lançar sem internet (fila "pendente de envio")
  sino: true,               // sino com o boletim diário automático (Edge Function boletim-diario)
  copilotoFerramentas: true, // Copiloto consulta o banco por ferramentas somente leitura
  voz: true,                // microfone no Copiloto (só aparece se o navegador suportar)
  modoApresentacao: true,   // roteiro guiado dos 4 minutos ao vivo + ensaio
  telaLogin: true,          // abre a tela de entrada por nome de usuário (login.html) antes do sistema
  visual3D: true,            // Obra em 3D mais elaborada (js/modelo3d-visual.js); false = volta ao 3D anterior (js/modelo3d.js)
  interativo: true,          // gráficos com dica ao passar o mouse (Curva S com IDP/IDC) e cards que abrem explicação + evolução (js/interativo.js)
  cenariosSimples: true,     // Simulações de prazo para leigos: recomendação, corrida até a entrega e cartões (js/cenarios-simples.js)
  risco: true,               // chance de entregar no prazo (Monte Carlo com 2.000 simulações) em Simulações de prazo (js/risco.js)
  gantt: true,               // tela Cronograma: Gantt interativo planejado × previsto com caminho crítico (js/gantt.js)
  quadroRestricoes: true,    // quadro de restrições (Last Planner) em Planejamento semanal: arrastar para Resolvidas grava na tabela 22 (js/restricoes-quadro.js)
  copilotoAcoes: true,      // ações sugeridas para recuperar o prazo, no Copiloto e em Simulações de prazo (js/sugestoes.js)
  visualCeramica: true,     // visual do projeto Cerâmica em todas as telas (js/visual-ceramica.js + lume-ceramica.css); false = visual de 28/11
  relatorioSemanal: true,   // relatório da semana em PDF (aviso semanal no Visão geral + botão) (js/relatorio-semanal.js)
  celular: true             // ajustes para celular e aviso "feito para computador" (js/celular.js + lume-celular.css); no computador nada muda
};
(function () {
  let modo = null;
  try { const q = new URLSearchParams(location.search).get("recursos"); if (q === "0" || q === "1") localStorage.setItem("pcp_recursos", q); modo = localStorage.getItem("pcp_recursos"); } catch (e) { /* sem storage: vale o padrão acima */ }
  if (modo === "0") Object.keys(window.RECURSOS).forEach(k => { window.RECURSOS[k] = false; });
})();

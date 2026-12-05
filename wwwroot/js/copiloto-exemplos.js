/* Copiloto no modo público (05/12/2026). Não altera o copiloto.js: troca só os cliques do painel, por fora.
 * - As perguntas de exemplo têm resposta salva (gerada uma vez pelo próprio Copiloto com os dados reais de 13/11/2026):
 *   clicar nelas mostra a resposta na hora, sem chamar a IA e sem gastar a cota do dia.
 * - Pergunta nova vai para a IA (função copiloto no Supabase), com limite de 5 por dia por pessoa e 100 por dia no total.
 *   Quando o limite chega, o painel mostra o aviso e as perguntas de exemplo, que continuam funcionando.
 */
(function (root) {
  "use strict";
  const C = root.COPILOTO; if (!C || typeof document === "undefined") return;
  const DATA_SALVA = "13/11/2026";
  // Respostas copiadas do Copiloto em 05/12/2026, data de status 13/11/2026 (texto e fonte como ele devolveu).
  const SALVAS = [
    {"q":"Qual é o término previsto da obra?","r":"O término previsto da obra é 13/05/2027 (du 260). A linha de base termina em 05/04/2027 (du 233), com um atraso de 17 dias úteis sobre o prazo contratual (du 243) e multa estimada em R$ 453.900,00.","fonte":"previsão de término · rede das tabelas 03, 04 e 16; data de status 13/11/2026"},
    {"q":"Qual é o IDC de cada fase?","r":"O Índice de Desempenho de Custo (IDC) de cada fase é:\n\n- Projetos e licenças: 0,97\n- Canteiro e infraestrutura: 0,84\n- Estrutura e edificação: 0,99\n- Instalações prediais e utilidades: –\n- Equipamentos de processo: 0,85\n- Sistemas e pessoas: 0,98\n- Comissionamento e partida: –","fonte":"valor agregado por fase; até 13/11/2026"},
    {"q":"Qual é o pior fornecedor e por quê?","r":"O pior fornecedor é o F05 (Coberturas Nordeste), pois apresenta um OTD (On-Time Delivery) de 0,0%: foram 4 pedidos realizados e entregues, mas nenhum deles foi no prazo (acumulando 12 dias de atraso).","fonte":"fornecedores, tabela 18 (pedidos de compra) e 19"},
    {"q":"Qual foi o PPC da semana 45?","r":"Na semana 45 (2026-S45, início em 03/11/2026), o PPC foi de 75,0%, com 3 de 4 pacotes concluídos. A causa do não cumprimento foi PROJETO (atividade A14).","fonte":"tabela 21 (plano semanal), semana 2026-S45"},
    {"q":"Qual é o OEE do PT03?","r":"O OEE do posto PT03 (Descarga no pátio) é de 55,4% (disponibilidade 67,9%, desempenho 81,9%, qualidade 99,6%); previsto 71,2%; MTBF 88 h; MTTR 6,7 h.","fonte":"OEE dos postos do site atual · tabelas 26 e 27; apontamentos até 13/11/2026, janela 31/08/2026 a 06/11/2026"}
  ];
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = id => document.getElementById(id);
  const salva = q => SALVAS.find(x => norm(x.q) === norm(q));

  function mostrarSalva(s) {
    const saida = $("copSaida"), resp = $("copResp"), fonte = $("copFonte"); if (!saida) return;
    saida.style.display = "block"; resp.textContent = s.r;
    fonte.textContent = `Fonte: ${s.fonte} · resposta salva (dados de ${DATA_SALVA}), sem usar a IA`;
  }
  function mostrarLimite() {
    const resp = $("copResp"), fonte = $("copFonte"); if (!resp) return;
    fonte.textContent = "";
    resp.innerHTML = `<p style="margin:0 0 8px"><b>Limite diário do copiloto atingido.</b> Veja as perguntas de exemplo abaixo.</p>` +
      (SALVAS.length ? `<div class="cop-ex">${SALVAS.map(s => `<button class="btn btn-ghost btn-xs" type="button" data-salva="${esc(s.q)}">${esc(s.q)}</button>`).join("")}</div>` : "");
    resp.querySelectorAll("[data-salva]").forEach(b => (b.onclick = () => { $("copQ").value = b.dataset.salva; mostrarSalva(salva(b.dataset.salva)); }));
  }
  async function perguntarPublico(texto) {
    const q = (texto || ($("copQ") && $("copQ").value) || "").trim(); if (!q) return null;
    const s = salva(q); if (s) { mostrarSalva(s); return { resposta: s.r, fonte: s.fonte, salva: true }; }
    const r = await C.perguntar(q);
    if (r && r.codigo === "limite_diario") mostrarLimite();
    return r;
  }
  function ligarPainel() {
    const p = $("copPainel"); if (!p || p.dataset.publico) return; p.dataset.publico = "1";
    const b = $("copEnviar"); if (b) b.onclick = () => perguntarPublico();
    p.querySelectorAll(".cop-ex [data-q]").forEach(x => {
      x.onclick = () => { $("copQ").value = x.dataset.q; perguntarPublico(x.dataset.q); };
      if (salva(x.dataset.q)) x.title = "Resposta salva: aparece na hora, sem gastar a cota do dia";
    });
    const q = $("copQ"); if (q) q.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); perguntarPublico(); } });
    p.querySelectorAll(".section-sub").forEach(el => { if (/perguntas por minuto/.test(el.textContent)) el.textContent = "Responde só com o resumo dos cálculos do sistema na data escolhida. Perguntas novas: até 5 por dia. As de exemplo respondem na hora, sem limite."; });
  }
  const at = C.atualizar;
  C.atualizar = n => { const r = at(n); ligarPainel(); return r; };
  C.perguntarPublico = perguntarPublico; C.SALVAS = SALVAS;
})(window);

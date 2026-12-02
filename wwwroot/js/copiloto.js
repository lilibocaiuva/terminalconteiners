/* Copiloto: painel lateral que pergunta ao Claude sobre os números do sistema.
 * O resumo é montado aqui, a partir do calc.js na data escolhida no topo, e vai para a Edge Function "copiloto" do Supabase
 * (supabase/functions/copiloto). O modelo só pode responder com esse resumo e termina com "Fonte: tabela, filtro".
 * Arquivo próprio: não mexe nas telas existentes; o app.js só chama COPILOTO.atualizar() depois de cada cálculo.
 */
(function (root) {
  "use strict";
  let estado = null; // { M, R, D, P }
  const br = (n, c = 2) => (isFinite(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }) : "–");
  const pct = (n, c = 1) => (isFinite(n) ? br(100 * n, c) + "%" : "–");
  const rs = n => (isFinite(n) ? "R$ " + br(n, 2) : "–");
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Onda 3 (item 4): com RECURSOS.copilotoFerramentas, o Copiloto também consulta o banco por ferramentas somente leitura (supabase/functions/copiloto/ferramentas.js).
  const FERR = () => !!(root.RECURSOS && root.RECURSOS.copilotoFerramentas), VOZ = () => !!(root.RECURSOS && root.RECURSOS.voz);
  const EXEMPLOS_FERR = ["Quais pedidos do fornecedor F03 estão atrasados?", "Qual encarregado tem a pior RUP?", "Como está o avanço da zona GALPAO?"];
  const EXEMPLOS = ["Qual é o término previsto da obra?", "Qual é o IDC de cada fase?", "Qual é o pior fornecedor e por quê?", "Qual foi o PPC da semana 45?", "Qual é o OEE do PT03?"];

  // Um bloco por assunto, sempre com [tabela; filtro] na primeira linha: é daí que o modelo tira a "Fonte".
  function montarResumo() {
    if (!estado) return "";
    const { M, R, D, P } = estado, ate = "até " + dbr(D), B = [];
    const E = R.E, PV = R.PV;
    B.push(`[previsão de término · rede das tabelas 03, 04 e 16; data de status ${dbr(D)}]\n` +
      `término previsto ${dbr(PV.dataFim)} (du ${PV.fim}); linha de base termina em ${dbr(M.dataDeDu(M.fim))} (du ${M.fim}); prazo contratual du ${PV.duContrato}; ` +
      `atraso sobre o contrato ${PV.atrasoContrato} du; multa estimada ${rs(PV.multa)}; atividades críticas não concluídas: ${PV.critica.join(", ") || "nenhuma"}`);
    B.push(`[valor agregado · tabelas 12, 16 e 20; ${ate}]\n` +
      `BAC ${rs(E.bac)}; VP ${rs(E.vp)}; VA ${rs(E.va)}; CR (custo direto) ${rs(E.cr)}; custo indireto ${rs(E.crIndireto)}; IDP ${br(E.idp, 3)}; IDC ${br(E.idc, 3)}; ` +
      `EAC ${rs(E.eac)}; avanço físico real ${pct(E.avancoReal)} × previsto ${pct(E.avancoPlan)}`);
    B.push(`[valor agregado por fase · tabelas 12, 16 e 20; ${ate}]\n` + R.F.map(f =>
      `${f.fase}: orçamento ${rs(f.bac)}; VP ${rs(f.vp)}; VA ${rs(f.va)}; CR ${rs(f.cr)}; IDP ${f.vp ? br(f.va / f.vp, 2) : "–"}; IDC ${f.cr ? br(f.va / f.cr, 2) : "–"}; físico ${pct(f.av)} × previsto ${pct(f.plan)}`).join("\n"));
    B.push(`[PPC por semana · tabela 21 (plano semanal); semanas iniciadas ${ate}]\n` + R.PPC.semanas.map(w =>
      `${w.semana} (início ${dbr(w.ini)}): ${w.ok} de ${w.n} pacotes concluídos, PPC ${pct(w.ppc)}, acumulado ${pct(w.acum)}`).join("\n") +
      `\nPPC acumulado ${pct(R.PPC.ppcAcum)}; últimas 4 semanas ${pct(R.PPC.ppcUlt4)}; meta ${pct(R.PPC.meta, 0)}; causas (Pareto): ` + R.PPC.pareto.map(c => `${c.causa} ${c.q}`).join(", "));
    B.push(`[fornecedores · tabela 18 (pedidos de compra) e 19; pedidos ${ate}, ordenados do pior OTD para o melhor]\n` + R.CO.porForn.map(f =>
      `${f.forn} ${f.nome || ""}: ${f.n} pedidos, ${f.ent} entregues, ${f.noPrazo} no prazo, OTD ${pct(f.otd)}, dias de atraso somados ${br(f.diasAtraso, 0)}, rejeição ${pct(f.pctRej)}, fretes expressos ${f.expresso}`).join("\n") +
      `\nOTD geral ${pct(R.CO.otdGeral)}; pedidos em aberto ${R.CO.abertos.length}; atrasados ${R.CO.atrasados.length}`);
    B.push(`[OEE dos postos do site atual · tabelas 26 e 27; apontamentos ${ate}${R.OP.janela ? `, janela ${dbr(R.OP.janela[0])} a ${dbr(R.OP.janela[1])}` : ""}]\n` + R.OP.postos.map(p =>
      `${p.posto} ${p.nome}: OEE ${pct(p.oee)} (disponibilidade ${pct(p.A)}, desempenho ${pct(p.P)}, qualidade ${pct(p.Q)}); previsto ${pct(p.previsto)}; MTBF ${isFinite(p.mtbf) ? br(p.mtbf, 0) + " h" : "sem falhas"}; MTTR ${br(p.mttr, 1)} h`).join("\n"));
    const m3 = P.oeeTurno && P.oeeTurno(M, "PT03", "2026-09-29", 1);
    if (m3) B.push(`[OEE de um turno (folha M3) · tabela 27; PT03, 29/09/2026, turno 1]\nOEE ${pct(m3.oee)}; disponibilidade ${pct(m3.A)}; eficiência ${pct(m3.E)}; qualidade ${pct(m3.Q)}; maior perda: ${m3.maiorPerda}`);
    const rup = R.RUP.lista; if (rup.length) B.push(`[RUP real × orçada · tabelas 15 e 16; ${ate}]\npiores: ` + rup.slice(0, 5).map(x => `${x.id} ${x.desvio.toFixed(2)}×`).join(", ") + "; melhores: " + rup.slice(-5).map(x => `${x.id} ${x.desvio.toFixed(2)}×`).join(", "));
    B.push(`[efetivo · tabela 15; ${ate}]\npico ${R.EF.pico} pessoas (limite ${R.EF.limite}); absenteísmo ${pct(R.EF.absenteismo)}; hora extra ${pct(R.EF.pctHE)}; dias acima do limite ${R.EF.acima.length}`);
    B.push(`[equipamentos de obra · tabela 17; ${ate}, 5 piores disponibilidades]\n` + R.EQ.slice().sort((a, b) => a.disponibilidade - b.disponibilidade).slice(0, 5).map(e =>
      `${e.id} (${e.tipo}): disponibilidade ${pct(e.disponibilidade)}, utilização ${pct(e.utilizacao)}, falhas ${e.falhas}`).join("\n"));
    return B.join("\n\n");
  }

  function montarPainel() {
    if (document.getElementById("copBtn")) return;
    const css = document.createElement("style");
    css.textContent = `#copBtn{position:fixed;right:20px;bottom:20px;z-index:60}
      #copPainel{position:fixed;top:var(--navbar-h,64px);right:0;height:calc(100vh - var(--navbar-h,64px));width:min(420px,100vw);z-index:1000;background:var(--surface,#0f1724);border-left:1px solid var(--border,#26364d);
        box-shadow:var(--shadow,0 0 24px rgba(0,0,0,.4));padding:16px;display:none;flex-direction:column;gap:10px;overflow:auto;color:var(--text,#e6edf6)}
      #copPainel.aberto{display:flex} #copPainel textarea{width:100%;min-height:70px;resize:vertical}
      #copResp{white-space:pre-wrap;line-height:1.5} .cop-fonte{margin-top:8px;font-size:.85em;color:var(--text-secondary,#8599b5)}
      .cop-ex{display:flex;flex-wrap:wrap;gap:6px}`;
    document.head.appendChild(css);
    const btn = document.createElement("button"); btn.id = "copBtn"; btn.className = "btn btn-primary"; btn.innerHTML = '<i data-lucide="sparkles"></i>Copiloto';
    const p = document.createElement("aside"); p.id = "copPainel"; p.setAttribute("aria-label", "Copiloto");
    p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">Copiloto</h3><button class="btn btn-ghost btn-xs" id="copFechar">Fechar</button></div>
      <p class="section-sub" id="copData"></p>
      <div class="cop-ex">${EXEMPLOS.concat(FERR() ? EXEMPLOS_FERR : []).map(q => `<button class="btn btn-ghost btn-xs" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
      <textarea class="select-input" id="copQ" maxlength="500" placeholder="Pergunte sobre prazo, custo, PPC, fornecedores, OEE…"></textarea>
      <div style="display:flex;gap:8px"><button class="btn btn-primary" id="copEnviar" style="flex:1">Perguntar</button><button class="btn btn-ghost" id="copMic" title="Falar a pergunta" aria-label="Falar a pergunta" style="display:none"><i data-lucide="mic"></i></button></div>
      <div class="card glass" id="copSaida" style="display:none"><div id="copResp"></div><div class="cop-fonte" id="copFonte"></div></div>
      <p class="section-sub" style="font-size:.8em">Responde só com o resumo dos cálculos do sistema na data escolhida. Até 10 perguntas por minuto.</p>`;
    document.body.appendChild(btn); document.body.appendChild(p);
    btn.onclick = () => { p.classList.add("aberto"); atualizarData(); document.getElementById("copQ").focus(); };
    document.getElementById("copFechar").onclick = () => p.classList.remove("aberto");
    p.querySelectorAll("[data-q]").forEach(b => (b.onclick = () => { document.getElementById("copQ").value = b.dataset.q; perguntar(); }));
    document.getElementById("copEnviar").onclick = () => perguntar();
    microfone();
  }
  // Microfone (Web Speech API, pt-BR): só aparece se o navegador suportar e RECURSOS.voz estiver ligado.
  function microfone() {
    const SR = root.SpeechRecognition || root.webkitSpeechRecognition, b = document.getElementById("copMic");
    if (!SR || !VOZ() || !b) return;
    b.style.display = ""; let rec = null;
    b.onclick = () => {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = "pt-BR"; rec.interimResults = true; rec.maxAlternatives = 1;
      const q = document.getElementById("copQ"); b.innerHTML = '<i data-lucide="square"></i>'; b.title = "Ouvindo… clique para parar";
      rec.onresult = e => { q.value = [...e.results].map(r => r[0].transcript).join(" "); if (e.results[e.results.length - 1].isFinal) { rec.stop(); perguntar(); } };
      rec.onerror = e => { const r = document.getElementById("copResp"); document.getElementById("copSaida").style.display = "block"; r.textContent = "Microfone: " + (e.error === "not-allowed" ? "permissão negada no navegador." : e.error); };
      rec.onend = () => { rec = null; b.innerHTML = '<i data-lucide="mic"></i>'; b.title = "Falar a pergunta"; };
      rec.start();
    };
  }
  function atualizarData() { const el = document.getElementById("copData"); if (el && estado) el.textContent = `Dados de ${dbr(estado.D)} (data escolhida no topo).`; }

  async function perguntar(texto) {
    const q = (texto || document.getElementById("copQ").value || "").trim(), saida = document.getElementById("copSaida"), resp = document.getElementById("copResp"), fonte = document.getElementById("copFonte"), b = document.getElementById("copEnviar");
    if (!q) return null;
    saida.style.display = "block"; fonte.textContent = "";
    if (!root.Store || !root.Store.client) { resp.textContent = "O Copiloto precisa do banco na nuvem (Supabase configurado)."; return null; }
    resp.textContent = "Pensando…"; b.disabled = true;
    try {
      const { data, error } = await root.Store.client.functions.invoke("copiloto", { body: { pergunta: q, resumo: root.COPILOTO.montarResumo(), ...(FERR() && estado ? { modo: "ferramentas", data: estado.D } : {}) } });
      let r = data;
      if (error) { try { r = await error.context.json(); } catch (e) { r = { erro: error.message }; } }
      if (!r || r.erro) { resp.textContent = (r && r.erro) || "Sem resposta."; return r; }
      resp.textContent = r.resposta; fonte.textContent = (r.fonte ? "Fonte: " + r.fonte : "Fonte: (o modelo não indicou)") + (r.ferramentas && r.ferramentas.length ? "  ·  consultou: " + r.ferramentas.map(f => f.nome).join(", ") : "");
      return r;
    } catch (e) { resp.textContent = "Falha ao chamar o Copiloto: " + e.message; return null; } finally { b.disabled = false; }
  }

  function atualizar(novo) { estado = novo; montarPainel(); atualizarData(); }
  root.COPILOTO = { atualizar, montarResumo, perguntar, EXEMPLOS };
})(window);

/* Interface do sistema PCP · Terminal Baía Norte (G4). Layout e tema herdados do VLTManager. */
(function () {
  "use strict";
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const P = window.PCP, FM = window.FORMS, CFG = window.CFG;
  let T = {}, M = null, D = CFG.DATA_STATUS, R = {}, charts = {}, th = null, d3 = null, ocupado = false;

  /* ---------- formatação ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const br = (n, c = 2) => isFinite(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }) : "–";
  const pct = (n, c = 0) => isFinite(n) ? br(100 * n, c) + "%" : "–";
  const rs = n => isFinite(n) ? "R$ " + n.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) : "–";
  const mi = n => isFinite(n) ? "R$ " + br(n / 1e6, 2) + " mi" : "–";
  const dbr = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–";
  const chip = (txt, cls) => `<span class="chip ${cls}">${esc(txt)}</span>`;
  const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function toast(msg, tipo = "info") {
    const c = $("#toast-container"), t = document.createElement("div"); t.className = "toast " + tipo;
    t.innerHTML = `<span class="toast-dot"></span><span>${esc(msg)}</span>`; c.appendChild(t); setTimeout(() => t.remove(), 4500);
  }
  const tab = (cab, linhas, vazio = "Nada a mostrar.") => linhas.length
    ? `<table class="data-table"><thead><tr>${cab.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${linhas.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`
    : `<p class="section-sub" style="padding:8px 0">${vazio}</p>`;
  const kpi = (l, v, cls = "neutral", d = "") => `<div class="kpi-card"><div class="kpi-body"><span class="kpi-label">${l}</span><span class="kpi-value">${v}</span><span class="kpi-delta ${cls}">${d}</span></div></div>`;
  const barra = (v, cor) => `<div class="progress-bar-wrap" style="min-width:90px"><div class="progress-bar-fill" style="width:${Math.min(100, 100 * v).toFixed(0)}%;background:${cor}"></div></div>`;

  function graf(id, cfg) {
    if (!window.Chart) return; const el = $("#" + id); if (!el) return; charts[id]?.destroy();
    const txt = cssv("--text-secondary") || "#8599b5", grid = "rgba(133,153,181,.15)";
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { labels: { color: txt, boxWidth: 12 } } } }, cfg.options || {});
    const sc = cfg.options.scales || {}; Object.keys(sc).forEach(k => { sc[k].ticks = Object.assign({ color: txt }, sc[k].ticks || {}); sc[k].grid = Object.assign({ color: grid }, sc[k].grid || {}); });
    cfg.options.scales = sc; charts[id] = new Chart(el, cfg);
  }

  /* ---------- cálculo ---------- */
  function opcoesCompras() {
    return { deslocamentoDu: +$("#shiftDu").value || 0, margemDu: +$("#margemDu").value || 0, margemF03Du: +$("#margemF03").value || 0, alertaDu: +$("#alertaDu").value || 0, previsao: R.PV };
  }
  function calcular() {
    M = P.build(T); R = {};
    if (D > M.cal[M.cal.length - 1].d) D = M.cal[M.cal.length - 1].d;
    R.E = P.evm(M, D); R.PV = P.previsao(M, D); R.F = P.porFase(R.E); R.PPC = P.ppc(M, D); R.RUP = P.rup(M, R.E, D); R.EF = P.efetivo(M, D);
    R.CO = P.compras(M, D, opcoesCompras()); R.EQ = P.equipamentos(M, D); R.OP = P.operacao(M, D); R.RE = P.restricoes(M, D); R.QU = P.qualidade(M, D);
    R.AL = P.alertas(M, D, { deslocamentoDu: 0, margemDu: CFG.MARGEM_DU, margemF03Du: CFG.MARGEM_F03_DU, alertaDu: CFG.ALERTA_DU });
    if (window.COPILOTO) COPILOTO.atualizar({ M, R, D, P }); // painel Copiloto (js/copiloto.js) usa os cálculos da data escolhida
  }

  /* ---------- telas ---------- */
  function telaDashboard() {
    const E = R.E, PV = R.PV, Q = R.PPC, ix = v => (isFinite(v) ? (v >= 1 ? "up" : "down") : "neutral");
    const multaTxt = PV.atrasoContrato > 0 ? `multa projetada ${rs(PV.multa)}` : "dentro do contrato";
    $("#kpis").innerHTML =
      kpi("Avanço físico", pct(E.avancoReal, 1), E.avancoReal >= E.avancoPlan ? "up" : "down", `previsto ${pct(E.avancoPlan, 1)}`) +
      kpi("VP · valor planejado", mi(E.vp), "neutral", `BAC ${mi(E.bac)}`) + kpi("VA · valor agregado", mi(E.va), "neutral", "avanço físico × orçamento") +
      kpi("CR · custo real", mi(E.cr), "neutral", `direto; indireto ${mi(E.crIndireto)}`) +
      kpi("IDP (VA ÷ VP)", br(E.idp), ix(E.idp), E.idp >= 1 ? "no prazo" : "atrasado") + kpi("IDC (VA ÷ CR)", br(E.idc), ix(E.idc), E.idc >= 1 ? "dentro do custo" : "acima do custo") +
      kpi("EAC · estimativa no término", mi(E.eac), E.eac <= E.bac ? "up" : "down", `${E.eac > E.bac ? "+" : ""}${mi(E.eac - E.bac)} sobre o orçamento`) +
      kpi("Término previsto", dbr(PV.dataFim), PV.atrasoContrato > 0 ? "down" : "up", `${PV.atrasoContrato > 0 ? "+" : ""}${PV.atrasoContrato} du sobre o contrato (${dbr(P.ymd(M.P.data_contratual_entrega))}); ${multaTxt}`) +
      kpi("PPC acumulado", pct(Q.ppcAcum), Q.ppcAcum >= Q.meta ? "up" : "down", `${Q.concluidos} de ${Q.total} pacotes · meta ${pct(Q.meta)}`) +
      kpi("PPC últimas 4 semanas", pct(Q.ppcUlt4), Q.ppcUlt4 >= Q.meta ? "up" : "down", Q.ppcUlt4 >= Q.meta ? "na meta" : "abaixo da meta");
    const s = P.curvaS(M, D);
    graf("cS", { type: "line", data: { labels: s.lab.map(dbr), datasets: [["VP", s.vp, "#3b82f6"], ["VA", s.va, "#10b981"], ["CR", s.cr, "#ef4444"]].map(([label, data, borderColor]) => ({ label, data, borderColor, pointRadius: 0, tension: .25, spanGaps: false })) },
      options: { scales: { y: { ticks: { callback: v => (v / 1e6).toFixed(0) + " mi" } }, x: { ticks: { maxTicksLimit: 10 } } } } });
    graficoPPC("cP");
    const nivel = { red: 0, amber: 1 }, al = R.AL.slice().sort((a, b) => nivel[a.nivel] - nivel[b.nivel]);
    $("#tAlertas").innerHTML = (al.length ? `<p class="section-sub">${al.filter(a => a.nivel === "red").length} críticos · ${al.filter(a => a.nivel === "amber").length} atenção</p>` : "") +
      tab(["", "Área", "Alerta"], al.slice(0, 14).map(a => [chip(a.nivel === "red" ? "crítico" : "atenção", a.nivel), esc(a.area), esc(a.texto)]), "Sem alertas na data.") +
      (al.length > 14 ? `<p class="section-sub" style="padding-top:8px">+ ${al.length - 14} alertas: veja cada tela (Suprimentos, PPC e restrições, Equipamentos).</p>` : "");
    const c = P.conferir(M, D, CFG.CONTROLE), nm = { linhasMdo: "Linhas de mão de obra", hh: "Homens-hora", custo: "Custo direto (R$)", pedidos: "Pedidos emitidos" };
    $("#tConf").innerHTML = c ? tab(["Item", "Sistema", "Esperado", "Situação"], c.map(r => [nm[r.k], br(r.sistema, r.k === "custo" || r.k === "hh" ? 2 : 0), br(r.esperado, r.k === "custo" || r.k === "hh" ? 2 : 0), r.ok ? chip("confere", "green") : chip("difere", "red")]))
      + (D === "2026-11-13" ? '<p class="section-sub" style="padding-top:8px">Em 13/11 só fecha depois de lançar os boletins B1 a B10 da semana de campo (tela Lançamentos).</p>' : "")
      : '<p class="section-sub">Há números de controle do dossiê para 06/11/2026 e 13/11/2026. Escolha uma dessas datas.</p>';
    desenharCaderno();
  }
  function desenharCaderno() { // enunciado, seção 5: M1, M3 e M4 têm de bater com o caderno
    const S = P.subrede(M), O = P.oeeTurno(M, "PT03", "2026-09-29", 1), E16 = P.evm(M, "2026-10-16"), F = P.porFase(E16);
    const pct = v => (100 * v).toFixed(1).replace(".", ",") + "%", mil = v => br(v / 1000, 0);
    $("#tCad").innerHTML =
      `<p class="section-sub"><b>M1 · Sub-rede de 11 atividades</b> (tudo o que vem antes liberado no dia 0; tabelas 03, 04 e 07). Caminho crítico: <b>${S.criticas.join(" → ")}</b>, duração <b>${S.fim} du</b>. Quase críticas (folga ≤ 5 du): ${S.quaseCriticas.join(", ") || "nenhuma"}.</p>` +
      tab(["Ativ.", "Duração (du)", "Início cedo", "Término cedo", "Início tarde", "Término tarde", "Folga total", "Predecessoras"], S.lista.map(a => [a.id, a.dur, a.es, a.ef, a.ls, a.lf, a.folga === 0 ? chip("0 · crítica", "red") : a.folga, esc(a.preds || "—")])) +
      (O ? `<p class="section-sub" style="padding-top:12px"><b>M3 · OEE do ${O.posto} em 29/09/2026, turno 1</b> (tabela 27). Tempo operando = ${O.prog} − ${O.pl} − ${O.np} − ${O.su} = ${O.oper} min · disponibilidade ${pct(O.A)} · eficiência ${pct(O.E)} · qualidade ${pct(O.Q)} · <b>OEE ${pct(O.oee)}</b>. Maior perda: ${O.maiorPerda}.</p>` : '<p class="section-sub">M3: turno não encontrado na tabela 27.</p>') +
      `<p class="section-sub" style="padding-top:12px"><b>M4 · Valor agregado por fase em 16/10/2026</b> (R$ mil; tabelas 12, 16 e 20)</p>` +
      tab(["Fase", "Orçamento", "% previsto", "% físico", "VP", "VA", "CR", "IDP", "IDC"], F.map(f => [esc(f.fase), mil(f.bac), pct(f.plan), pct(f.av), mil(f.vp), mil(f.va), mil(f.cr), f.vp ? (f.va / f.vp).toFixed(2) : "—", f.cr ? (f.va / f.cr).toFixed(2) : "—"]).concat([["<b>Total</b>", mil(E16.bac), pct(E16.avancoPlan), pct(E16.avancoReal), mil(E16.vp), mil(E16.va), mil(E16.cr), E16.idp.toFixed(2), E16.idc.toFixed(2)]]));
  }
  function graficoPPC(id) {
    const Q = R.PPC, lab = Q.semanas.map(w => w.semana.slice(5));
    graf(id, { data: { labels: lab, datasets: [
      { type: "bar", label: "PPC da semana", data: Q.semanas.map(w => 100 * w.ppc), backgroundColor: Q.semanas.map(w => w.ppc >= Q.meta ? "rgba(16,185,129,.75)" : "rgba(59,130,246,.75)"), borderRadius: 4 },
      { type: "line", label: "PPC acumulado", data: Q.semanas.map(w => 100 * w.acum), borderColor: "#f59e0b", pointRadius: 0, tension: .3 },
      { type: "line", label: "Meta", data: Q.semanas.map(() => 100 * Q.meta), borderColor: "#ef4444", borderDash: [6, 4], pointRadius: 0 }] }, options: { scales: { y: { min: 0, max: 100 } } } });
  }

  function telaAvanco() {
    $("#tFase").innerHTML = tab(["Fase", "Orçamento", "Previsto", "Real", "Desvio"], R.F.map(f => [esc(f.fase), mi(f.bac), pct(f.plan, 1), pct(f.av, 1), `<span style="color:${f.av >= f.plan - .005 ? "var(--green)" : "var(--red)"}">${br(100 * (f.av - f.plan), 1)} pp</span>`]));
    const r5 = l => l.map(x => [esc(x.id), esc(x.nome), br(x.real, 3), br(x.orc, 3), `<b style="color:${x.desvio > 1.1 ? "var(--red)" : x.desvio < 0.95 ? "var(--green)" : "var(--amber)"}">${br(x.desvio, 2)}×</b>`]);
    const cab = ["Atv", "Atividade", "Real", "Orç.", "Desvio"], L = R.RUP.lista;
    $("#tRup").innerHTML = "<p class='section-sub'>RUP em HH por unidade da atividade (tabelas 15 e 16 ÷ RUP orçada da tabela 03); desvio &gt; 1 é pior que o orçado." +
      (L.length < 10 ? ` Só ${L.length} atividades por esforço têm produção apontada até a data, por isso as duas listas se sobrepõem.` : "") + "</p><b>5 piores</b>" + tab(cab, r5(L.slice(0, 5))) +
      "<br><b>5 melhores</b>" + tab(cab, r5(L.slice(-5).reverse())) +
      "<br><b>Por encarregado (HH real ÷ HH orçado do que foi executado)</b>" + tab(["Encarregado", "Atividades", "Desvio"], R.RUP.porEnc.map(e => [esc(e.enc), e.n, `<b>${br(e.desvio, 2)}×</b>`]));
    const PV = R.PV.by;
    $("#tAtv").innerHTML = tab(["Atv", "Atividade", "Un.", "Orçado", "Executado", "Previsto", "Real", "", "Situação", "Início prev.", "Término prev.", "Folga (du)"],
      R.E.lista.map(a => { const p = PV[a.id], atras = a.plan - a.av > 0.05, conc = a.av >= 0.9999;
        const sit = conc ? chip("concluída", "green") : a.av > 0 ? (atras ? chip("em andamento · atrasada", "red") : chip("em andamento", "blue")) : (a.plan > 0 ? chip("não iniciada · atrasada", "red") : chip("não iniciada", "amber"));
        return [esc(a.id), esc(a.nome), esc(a.un), br(a.qtd, 0), br(a.q, a.q < 100 ? 1 : 0), pct(a.plan), pct(a.av), barra(a.av, conc ? "var(--green)" : atras ? "var(--red)" : "var(--blue)"), sit, dbr(p.dataInicio), dbr(p.dataFim), p.estado === "concluída" ? "–" : `<span style="color:${p.folga <= 0 ? "var(--red)" : "inherit"}">${p.folga}</span>`]; }));
  }

  function telaPPC() {
    graficoPPC("cP2"); const Q = R.PPC;
    graf("cPa", { data: { labels: Q.pareto.map(x => x.causa), datasets: [{ type: "bar", label: "Pacotes não cumpridos", data: Q.pareto.map(x => x.q), backgroundColor: "rgba(245,158,11,.75)", borderRadius: 4 },
      { type: "line", label: "% acumulado", yAxisID: "y1", data: Q.pareto.map(x => 100 * x.acum), borderColor: "#ef4444", pointRadius: 3 }] },
      options: { scales: { y1: { position: "right", min: 0, max: 100, grid: { display: false } } } } });
    $("#tPpcEnc").innerHTML = tab(["Encarregado", "Pacotes", "Cumpridos", "PPC"], Q.porEnc.map(e => [esc(e.enc), e.n, e.ok, `<b style="color:${e.ppc >= Q.meta ? "var(--green)" : "var(--red)"}">${pct(e.ppc)}</b>`]));
    $("#tPpcAtv").innerHTML = tab(["Atv", "Atividade", "Pacotes", "PPC"], Q.porAtv.filter(a => a.n >= 3).slice(0, 8).map(a => [esc(a.id), esc(a.nome), a.n, pct(a.ppc)]));
    const cor = r => r.vencida ? (r.status === "BLOQUEIA" ? "red" : "amber") : r.proxima ? "blue" : "green";
    $("#tRestr").innerHTML = tab(["Restrição", "Atv", "Tipo", "Responsável", "Necessária em", "Status", "Situação"], R.RE.filter(r => r.aberta).map(r => [esc(r.id), esc(r.ida), esc(r.tipo), esc(r.resp), dbr(r.nec), esc(r.status),
      r.vencida ? chip(`vencida há ${r.diasAtraso} dias`, cor(r)) : r.proxima ? chip("vence em até 15 dias", "blue") : chip("no prazo", "green")]), "Nenhuma restrição em aberto.");
  }

  function telaEfetivo() {
    const e = R.EF;
    $("#kpiEf").innerHTML = kpi("Pico de efetivo", e.pico, e.pico > e.limite ? "down" : "up", `limite do canteiro ${e.limite}`) + kpi("Dias acima do limite", e.acima.length, e.acima.length ? "down" : "up", "NR-18 · vivência") +
      kpi("Absenteísmo", pct(e.absenteismo, 1), "neutral", "1 − presente ÷ previsto") + kpi("Hora extra", pct(e.pctHE, 1), "neutral", "HE ÷ (normais + extras)");
    const cfgEf = () => ({ type: "bar", data: { labels: e.dias.map(x => dbr(x.d).slice(0, 5)), datasets: [
      { label: "Previsto", data: e.dias.map(x => x.prev), backgroundColor: "rgba(148,163,184,.5)" }, { label: "Presente", data: e.dias.map(x => x.pres), backgroundColor: "rgba(6,182,212,.8)" },
      { type: "line", label: `Limite ${e.limite}`, data: e.dias.map(() => e.limite), borderColor: "#ef4444", borderDash: [6, 4], pointRadius: 0 }] }, options: { scales: { x: { ticks: { maxTicksLimit: 14 } } } } }); // R8: o mesmo histograma vai para a tela Efetivo e para o dashboard
    graf("cE", cfgEf()); graf("cEd", cfgEf()); if ($("#hEd")) $("#hEd").textContent = `Efetivo real × previsto · absenteísmo ${pct(e.absenteismo, 1)} · pico ${e.pico} (limite ${e.limite})`;
    const nome = {}; (T["05_funcoes_mao_de_obra"] || []).forEach(f => { nome[f.funcao] = f.nome_funcao; });
    $("#tFunc").innerHTML = tab(["Função", "Nome", "Previsto (pessoa-dia)", "Presente", "Absenteísmo"], e.porFuncao.map(f => [esc(f.f), esc(nome[f.f] || ""), br(f.prev, 0), br(f.pres, 0), pct(f.abs, 1)]));
  }

  function telaSuprimentos() {
    const C = R.CO, atras = C.atrasados, venc = C.limites.filter(l => l.status === "VENCIDO" || l.status === "EMITIDO FORA DO PRAZO").length;
    $("#kpiSup").innerHTML = kpi("Pedidos", C.pedidos.length, "neutral", `${C.pedidos.filter(p => p.entregue).length} entregues · ${C.abertos.length} em aberto`) + kpi("Em aberto e atrasados", atras.length, atras.length ? "down" : "up", "prometido já passou") +
      kpi("Entregas no prazo (OTD)", pct(C.otdGeral), C.otdGeral >= .9 ? "up" : "down", "entregue ≤ data prometida") + kpi("Data-limite vencida", venc, venc ? "down" : "up", "pedido fora do prazo") +
      kpi("Fretes expressos", C.expressos.length, "neutral", `${C.expressosInuteis.length} sem necessidade (folga > 5 du)`);
    const cor = { VENCIDO: "red", "EMITIDO FORA DO PRAZO": "amber", ALERTA: "amber", OK: "green", EMITIDO: "green" };
    $("#tLim").innerHTML = `<p class="section-sub">Uso previsto vem da rede atualizada${(+$("#shiftDu").value) ? ` + ${$("#shiftDu").value} du` : ""}. Itens cujo fornecedor principal é F03 usam a margem maior.</p>` +
      tab(["Atv", "Material", "Qtd", "Uso previsto", "Lead (du)", "Margem (du)", "Pedir até", "Emitido em", "Situação"], C.limites.map(l => [esc(l.ida), esc(l.material), br(l.qtd, 0) + " " + esc(l.un), dbr(l.uso), l.lead, l.margem, `<b>${dbr(l.limite)}</b>`, dbr(l.emitido),
        chip(l.status === "ALERTA" ? `alerta · ${l.dias} du` : l.status === "VENCIDO" ? `vencido há ${-l.dias} du` : l.status.toLowerCase(), cor[l.status])]), "Sem itens a pedir.");
    $("#tPed").innerHTML = tab(["Pedido", "Material", "Atv", "Forn.", "Prometido", "Atraso (dias)"], C.abertos.slice().sort((a, b) => (b.atraso - a.atraso)).map(p => [esc(p.id), esc(p.mat), esc(p.ida), esc(p.forn), dbr(p.prom), p.prom && p.prom < D ? `<b style="color:var(--red)">${p.atraso}</b>` : "–"]), "Nenhum pedido em aberto.");
    $("#tForn").innerHTML = tab(["Forn.", "Nome", "Pedidos", "OTD", "Dias de atraso", "Reposições", "Expressos", "Rejeição FVM", "Requisição→pedido (dias)"], C.porForn.map(f => [esc(f.forn), esc(f.nome), f.n, `<b style="color:${f.otd >= .9 ? "var(--green)" : "var(--red)"}">${pct(f.otd)}</b>`, f.diasAtraso, f.reposicao, f.expresso, pct(f.pctRej, 1), br(f.medReqPed, 1)]));
    $("#tExp").innerHTML = tab(["Pedido", "Material", "Atv", "Folga (du)", "Frete (R$)", "Necessidade na linha de base"], C.expressosInuteis.map(p => [esc(p.id), esc(p.mat), esc(p.ida), p.folga, br(p.frete, 2), dbr(p.nec)]), "Nenhum.");
  }

  function telaEquip() {
    const PT = P.equipamentosPorTipo(M, D);
    const porTipo = "<b>Por tipo de equipamento (R10)</b>" + tab(["Tipo", "Descrição", "Unidades", "Disponibilidade", "Utilização", "Ociosidade", "Falhas", "MTBF (h)", "MTTR (h)", "Custo ocioso"],
      PT.map(t => [esc(t.tipo), esc(t.descricao || ""), t.unidades, pct(t.disponibilidade, 1), pct(t.utilizacao, 1), pct(t.ociosidade, 1), t.falhas, isFinite(t.mtbf) ? br(t.mtbf, 0) : "sem falhas", br(t.mttr, 1), rs(t.custoOcioso)]), "Sem apontamentos até a data.") +
      "<p class='section-sub'>Disponibilidade = 1 − (corretiva + preventiva) ÷ horas disponíveis; MTBF = horas operando ÷ falhas; MTTR = horas de corretiva ÷ falhas (Anexo D).</p><br><b>Por unidade</b>";
    $("#tEq").innerHTML = porTipo + tab(["Equip.", "Tipo", "Dias", "Disponibilidade", "Utilização", "Ociosidade", "Falhas", "MTBF (h)", "MTTR (h)", "Horas desde preventiva", "Preventiva", "Custo ocioso"],
      R.EQ.map(e => [esc(e.id), esc(e.tipo), e.dias, pct(e.disponibilidade, 1), pct(e.utilizacao, 1), pct(e.ociosidade, 1), e.falhas, isFinite(e.mtbf) ? br(e.mtbf, 0) : "sem falhas", br(e.mttr, 1),
        `${br(e.desdePrev, 0)} de ${e.intervalo}`, e.preventivaVencida ? chip("vencida", "red") : e.preventivaVencendo ? chip("vence em breve", "amber") : chip("ok", "green"), rs(e.custoOcioso)]), "Sem apontamentos até a data.");
    const op = R.OP; $("#tOp").innerHTML = (op.janela ? `<p class="section-sub">Janela do apontamento: ${dbr(op.janela[0])} a ${dbr(op.janela[1])}. OEE = disponibilidade × desempenho × qualidade. MTBF = horas em operação ÷ corretivas da janela; MTTR = horas de parada ÷ corretivas.</p>` : "") +
      tab(["Posto", "Nome", "Disponib.", "Desempenho", "Qualidade", "OEE real", "OEE previsto", "Diferença", "Paradas não plan.", "Setup", "MTBF (h)", "MTTR (h)", "MTTR 12 meses (h)"],
        op.postos.map(p => [esc(p.posto), esc(p.nome), pct(p.A, 1), pct(p.P, 1), pct(p.Q, 1), `<b>${pct(p.oee, 1)}</b>`, pct(p.previsto, 1), `<span style="color:${p.oee >= p.previsto ? "var(--green)" : "var(--red)"}">${br(100 * (p.oee - p.previsto), 1)} pp</span>`, pct(p.paradasNaoPlan, 1), pct(p.setupPct, 1), isFinite(p.mtbf) ? br(p.mtbf, 0) : "sem falhas", br(p.mttr, 1), br(p.mttr12m, 1)]), "Sem apontamento de produção.");
  }

  function telaQualidade() {
    const q = R.QU;
    $("#kpiQ").innerHTML = kpi("Inspeções (FVS)", q.inspecoes, "neutral", `${q.reprovadas} reprovada(s)`) + kpi("Taxa de reprovação", pct(q.taxa, 1), q.taxa > .1 ? "down" : "up", `${q.itensRep} de ${q.itens} itens`) +
      kpi("HH de retrabalho estimado", br(q.hhRetrabalho, 0), "neutral", "das FVS reprovadas") + kpi("Acidentes", q.acidentes, q.acidentes ? "down" : "up", `${q.diasPerdidos} dias perdidos · ${q.ocorrencias.length} ocorrências`);
    $("#tFvs").innerHTML = tab(["FVS", "Data", "Atv", "Lote", "Verificados", "Reprovados", "Resultado"], q.lista.slice(0, 15).map(r => [esc(r.id_inspecao), dbr(P.ymd(r.data)), esc(r.id_atividade), esc(r.lote), esc(r.itens_verificados), esc(r.itens_reprovados), r.resultado === "APROVADO" ? chip("aprovado", "green") : chip("reprovado", "red")]));
    $("#tOc").innerHTML = tab(["Ocorrência", "Data", "Tipo", "Atv", "Função", "Dias perdidos", "Hora extra no dia", "Chuva"], q.ocorrencias.map(o => [esc(o.id), dbr(o.d), o.tipo === "QUASE_ACIDENTE" ? chip("quase acidente", "amber") : chip(o.tipo.toLowerCase().replace(/_/g, " "), "red"), esc(o.ida), esc(o.funcao), o.diasPerdidos, o.he ? "sim" : "não", o.chuva ? "sim" : "não"]));
  }

  /* ---------- modelo 3D ---------- */
  const cor3 = av => { const a = Math.max(0, Math.min(1, av)); const c = a < .5 ? [[239, 68, 68], [245, 158, 11], a / .5] : [[245, 158, 11], [16, 185, 129], (a - .5) / .5];
    return c[0].map((v, i) => Math.round(v + (c[1][i] - v) * c[2])); };
  function iniciar3D() {
    const box = $("#cv3");
    if (!window.THREE) { $("#msg3").textContent = "Biblioteca Three.js não carregou (sem internet?). Recarregue a página."; return false; }
    if (th) return true;
    const w = box.clientWidth || 900, h = box.clientHeight || 520, Z = M.g("13_layout_zonas"), ter = Z.find(z => z.id_zona === "TERRENO") || { largura_x_m: 190.9, comprimento_y_m: 472 };
    const TW = P.num(ter.largura_x_m), TL = P.num(ter.comprimento_y_m);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, w / h, 1, 5000), ren = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.setSize(w, h); box.appendChild(ren.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, .7)); const sun = new THREE.DirectionalLight(0xffffff, .7); sun.position.set(-200, 500, 200); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(TW, TL), new THREE.MeshLambertMaterial({ color: 0x2b3a4d })); ground.rotation.x = -Math.PI / 2; ground.position.set(TW / 2, -0.05, -TL / 2); scene.add(ground);
    const meshes = {};
    Z.filter(z => z.id_zona !== "TERRENO").forEach(z => {
      const x = P.num(z.x_m), y = P.num(z.y_m), ww = P.num(z.largura_x_m), ll = P.num(z.comprimento_y_m), edif = z.tipo_zona === "EDIFICACAO", filhoEdif = z.id_zona_pai === "GALPAO";
      const g = new THREE.BoxGeometry(ww, 1, ll); g.translate(0, 0.5, 0);
      const mat = new THREE.MeshLambertMaterial({ color: 0x64748b, transparent: edif, opacity: edif ? 0.28 : 1, depthWrite: !edif });
      const m = new THREE.Mesh(g, mat); m.position.set(x + ww / 2, filhoEdif ? 0.02 : 0, -(y + ll / 2)); m.userData = { id: z.id_zona, nome: z.nome_zona, H: P.num(z.altura_m), edif };
      scene.add(m);
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 })); ed.position.copy(m.position); scene.add(ed);
      m.userData.ghost = ed; meshes[z.id_zona] = m;
    });
    let az = 0.55, pol = 0.95, dist = Math.max(TL * 1.25, 500), arrastando = false, px = 0, py = 0, mover = false; // mover: botão direito ou Shift arrasta a vista (Anexo B: girar, aproximar, arrastar)
    const alvo = new THREE.Vector3(TW / 2, 0, -TL / 2), ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), c = ren.domElement;
    c.style.touchAction = "none";
    c.addEventListener("pointerdown", e => { arrastando = true; mover = e.button === 2 || e.shiftKey; px = e.clientX; py = e.clientY; c.setPointerCapture(e.pointerId); });
    c.addEventListener("contextmenu", e => e.preventDefault());
    let clique = null;
    c.addEventListener("pointerup", e => { arrastando = false; if (clique && Math.abs(e.clientX - clique[0]) + Math.abs(e.clientY - clique[1]) < 5) mostrarZona(); });
    c.addEventListener("pointerdown", e => { clique = [e.clientX, e.clientY]; });
    const mostrarZona = () => { // R12: clique na zona mostra as atividades e o avanço
      ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(Object.values(meshes).filter(m => m.visible), false)[0], box3 = $("#info3");
      if (!hit || !th.info) { box3.style.display = "none"; return; }
      const z = th.info[hit.object.userData.id]; if (!z) return; const E = th.E;
      const linhas = (z.atividades || []).map(id => E.lista.find(a => a.id === id)).filter(Boolean)
        .map(a => [esc(a.id), esc(a.nome), pct(a.plan), pct(a.av), a.av >= a.plan - .005 ? chip("em dia", "green") : chip("atrasada", "red")]);
      box3.style.display = "block";
      box3.innerHTML = `<b>${esc(z.id)} · ${esc(z.nome)}</b> — avanço real ${z.av == null ? "—" : pct(z.av)} · previsto ${z.plan == null ? "—" : pct(z.plan)} (média ponderada pelo custo orçado)` +
        tab(["Ativ.", "Atividade", "Previsto", "Real", "Situação"], linhas, "Nenhuma atividade ligada a esta zona na tabela 03.");
    };
    c.addEventListener("pointermove", e => {
      if (arrastando && mover) { const k = dist * .0012, dx = (e.clientX - px) * k, dy = (e.clientY - py) * k; // anda no chão, no sentido da tela
        alvo.x -= dx * Math.cos(az) + dy * Math.sin(az); alvo.z -= -dx * Math.sin(az) + dy * Math.cos(az); px = e.clientX; py = e.clientY; }
      else if (arrastando) { az -= (e.clientX - px) * .006; pol = Math.max(.15, Math.min(1.45, pol + (e.clientY - py) * .005)); px = e.clientX; py = e.clientY; }
      const r = c.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); th.mouse = [e.clientX - r.left, e.clientY - r.top];
    });
    c.addEventListener("pointerleave", () => { th.mouse = null; $("#tip3").style.display = "none"; });
    c.addEventListener("wheel", e => { e.preventDefault(); dist = Math.max(80, Math.min(1800, dist * (1 + e.deltaY * .001))); }, { passive: false });
    th = { scene, cam, ren, meshes, mouse: null };
    window.addEventListener("resize", () => { const w2 = box.clientWidth; if (w2) { ren.setSize(w2, box.clientHeight || 520); cam.aspect = w2 / (box.clientHeight || 520); cam.updateProjectionMatrix(); } });
    (function laco() {
      cam.position.set(alvo.x + dist * Math.sin(pol) * Math.sin(az), dist * Math.cos(pol), alvo.z + dist * Math.sin(pol) * Math.cos(az)); cam.lookAt(alvo);
      if (th.mouse) { ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(Object.values(meshes).filter(m => m.visible), false)[0], tip = $("#tip3");
        if (hit && th.info && th.info[hit.object.userData.id]) { const i = th.info[hit.object.userData.id]; tip.style.display = "block"; tip.innerHTML = `<b>${esc(i.id)}</b> · ${esc(i.nome)}<br>${i.av == null ? "sem atividade ligada" : `real ${pct(i.av)} · previsto ${pct(i.plan)}`}`; } else tip.style.display = "none"; }
      ren.render(scene, cam); requestAnimationFrame(laco);
    })();
    return true;
  }
  function atualizar3D() {
    if (!iniciar3D()) return; const slider = $("#sl3"), ini = M.dataDeDu(1);
    const total = Math.max(1, Math.ceil(P.diasEntre(ini, D) / 7)); slider.max = total;
    if (d3 == null || +slider.value > total) slider.value = total;
    const n = +slider.value, data = n >= total ? D : P.addDias(ini, n * 7); $("#dt3").textContent = dbr(data) + (data === D ? " (data de status)" : "");
    const E = P.evm(M, data), Z = P.zonas(M, data, E); th.info = {}; th.E = E; $("#info3").style.display = "none"; let leg = "";
    Z.forEach(z => { th.info[z.id] = z; const m = th.meshes[z.id]; if (!m) return; const tem = z.av != null, H = m.userData.H || 0.5, vis = Math.max(H, 0.8);
      if (!tem) { m.scale.y = vis; m.material.color.setRGB(.39, .45, .55); m.userData.ghost.scale.y = vis; return; }
      const c = cor3(z.av); m.material.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255);
      m.scale.y = Math.max(0.15, vis * (0.06 + 0.94 * z.av)); m.userData.ghost.scale.y = Math.max(0.15, vis * (0.06 + 0.94 * z.plan));
      leg += `<span class="chip ${z.av >= .66 ? "green" : z.av >= .33 ? "amber" : "red"}" style="margin:2px">${esc(z.id)} ${pct(z.av)} <small>(prev. ${pct(z.plan)})</small></span>`; });
    $("#leg3").innerHTML = leg + `<p class="section-sub" style="margin-top:8px">Cinza = zona sem atividade ligada no cadastro (tabela 03, campo id_zona). Cada zona sobe até a altura da tabela 13 conforme o avanço; o contorno branco mostra o previsto na linha de base.</p>`;
    if (window.EXTRA3D) $("#leg3").insertAdjacentHTML("beforeend", EXTRA3D.aplicar(th, M, P, data, E).html); // crítica atrasada em vermelho e equipamentos do dia (js/3d-extra.js)
    $("#msg3").textContent = `Avanço físico geral em ${dbr(data)}: ${pct(E.avancoReal, 1)} real × ${pct(E.avancoPlan, 1)} previsto.`; d3 = data;
  }
  let timer3 = null;
  function play3() {
    const b = $("#play3"), s = $("#sl3"); if (timer3) { clearInterval(timer3); timer3 = null; b.textContent = "▶ Reproduzir"; return; }
    if (+s.value >= +s.max) s.value = 0; b.textContent = "❚❚ Parar";
    timer3 = setInterval(() => { if (+s.value >= +s.max) { clearInterval(timer3); timer3 = null; b.textContent = "▶ Reproduzir"; return; } s.value = +s.value + 1; atualizar3D(); }, 350);
  }

  /* ---------- lançamentos ---------- */
  let ultimo = {};                                   // valores "grudentos" entre um lançamento e o seguinte
  const opcoesRef = ref => { const [t, k, l] = FM.REF[ref]; return (T[t] || []).map(r => [r[k], r[k] + (l && r[l] && l !== k ? " — " + r[l] : "")]); };
  const sel = (nome, ops, v) => `<select class="select-input" name="${nome}">${ops.map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v) ? " selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
  function desenharForm() {
    const tabela = $("#lt").value, F = FM.FORMS[tabela], u = ultimo[tabela] || {};
    $("#lf").innerHTML = '<div class="form-row">' + F.campos.map(c => {
      let v = u[c.k] != null ? u[c.k] : (c.def != null ? c.def : ""); if (c.t === "date" && !v) v = D; if (c.auto) v = FM.proximoId(tabela, T);
      let inp;
      if (c.t === "ref") inp = sel(c.k, [["", "—"]].concat(opcoesRef(c.ref)), v);
      else if (c.t === "sel") inp = sel(c.k, c.opts.map(o => [o, o || "—"]), v);
      else inp = `<input class="select-input" style="width:100%" name="${c.k}" type="${c.t === "date" ? "date" : c.t === "num" || c.t === "int" ? "number" : "text"}" ${c.t === "num" ? 'step="any"' : c.t === "int" ? 'step="1"' : ""} value="${esc(v)}" ${c.ph ? `placeholder="${esc(c.ph)}"` : ""}>`;
      return `<div class="form-group"><label>${c.k}${c.opc || c.de ? " <small>(opcional)</small>" : ""}</label>${inp}</div>`;
    }).join("") + '</div><div class="modal-footer"><button class="btn btn-primary" type="submit">Salvar lançamento</button></div>';
    const f = $("#lf"), atv = f.elements.id_atividade;
    if (atv) atv.onchange = () => { const a = M.A[atv.value]; if (!a) return; const set = (k, v) => { if (f.elements[k] && v != null) f.elements[k].value = v; };
      set("codigo_eap", a.eap); set("encarregado", a.enc === "—" ? "" : a.enc); set("unidade", a.un); set("id_zona", a.zona); };
    f.onsubmit = async ev => {
      ev.preventDefault(); if (ocupado) return; const d = Object.fromEntries(new FormData(f)); F.campos.forEach(c => { if (d[c.k] == null) d[c.k] = ""; });
      const erros = FM.validar(tabela, d, T), avisos = erros.filter(e => /possível erro|confira/.test(e)), duros = erros.filter(e => !avisos.includes(e));
      $("#lfErr").innerHTML = erros.length ? `<div class="chip red" style="display:block;white-space:normal;line-height:1.6">${erros.map(esc).join("<br>")}</div>` : "";
      if (duros.length) return; if (avisos.length && !confirm("Atenção:\n\n" + avisos.join("\n") + "\n\nSalvar mesmo assim?")) return;
      ocupado = true; try {
        const r = await Store.adicionar(tabela, [d], "manual");
        if (!r.inseridas) toast("Esse lançamento já existe (linha idêntica). Nada foi gravado.", "warning"); else toast("Lançamento salvo em " + tabela, "success");
        ultimo[tabela] = {}; F.campos.forEach(c => { if (c.sticky) ultimo[tabela][c.k] = d[c.k]; }); await recarregar(true);
      } catch (e) { toast("Erro ao salvar: " + e.message, "error"); } finally { ocupado = false; }
    };
    const rec = (T[tabela] || []).filter(r => r._manual).slice(-8).reverse();
    $("#lfRec").innerHTML = "<b>Lançados por este sistema</b>" + tab(F.campos.slice(0, 5).map(c => c.k).concat([""]), rec.map(r => F.campos.slice(0, 5).map(c => esc(r[c.k])).concat([`<button class="btn btn-danger btn-xs" data-rm="${tabela}|${esc(r._id || r._key)}">remover</button>`])), "Nada lançado ainda nesta tela.");
    $$("[data-rm]").forEach(b => b.onclick = async () => { const [t, id] = b.dataset.rm.split("|"), lin = (T[t] || []).find(r => String(r._id || r._key) === id); if (!lin || !confirm("Remover este lançamento?")) return;
      try { await Store.remover(t, lin); toast("Removido.", "success"); await recarregar(true); } catch (e) { toast("Erro: " + e.message, "error"); } });
  }
  function desenharRDO() {
    const box = $("#rdoBox"), ativ = M.acts.filter(a => !a.fixa || true);
    box.innerHTML = `<p class="section-sub">Escolha o dia e a atividade: a equipe prevista (tabela 07) já vem preenchida. Ajuste o presente e salve; o sistema grava a mão de obra e a produção juntas.</p>
      <div class="form-row"><div class="form-group"><label>Data</label><input type="date" class="select-input" id="rdoD" style="width:100%" value="${D}"></div>
      <div class="form-group"><label>Atividade</label>${sel("rdoA", [["", "—"]].concat(ativ.map(a => [a.id, a.id + " — " + a.nome])), "")}</div></div><div id="rdoT"></div>`;
    const montar = () => {
      const id = box.querySelector("[name=rdoA]").value, a = M.A[id], el = $("#rdoT"); if (!a) { el.innerHTML = ""; return; }
      const eq = (T["07_atividade_recursos"] || []).filter(r => r.id_atividade === id && r.tipo_recurso === "MAO_DE_OBRA");
      el.innerHTML = (eq.length ? tab(["Função", "Previsto", "Presente", "Horas normais", "Horas extras"], eq.map((r, i) => [esc(r.codigo_recurso), esc(r.quantidade),
        `<input class="select-input" style="width:80px" type="number" min="0" data-i="${i}" data-c="pres" value="${esc(r.quantidade)}">`, `<input class="select-input" style="width:90px" type="number" min="0" step="any" data-i="${i}" data-c="hn" value="${P.num(r.quantidade) * M.jornada}">`,
        `<input class="select-input" style="width:90px" type="number" min="0" step="any" data-i="${i}" data-c="he" value="0">`])) : '<p class="section-sub">Atividade sem equipe própria (contratada ou de duração fixa): lance só a produção.</p>') +
        `<div class="form-row" style="margin-top:12px"><div class="form-group"><label>Quantidade executada (${esc(a.un)})</label><input class="select-input" style="width:100%" type="number" step="any" id="rdoQ"></div>
        <div class="form-group"><label>Ocorrência</label>${sel("rdoO", [["", "—"], ["CHUVA", "CHUVA"], ["FALHA_EQUIPAMENTO", "FALHA_EQUIPAMENTO"], ["RETRABALHO", "RETRABALHO"]], "")}</div></div>
        <div class="form-row"><div class="form-group"><label>Horas perdidas por chuva</label><input class="select-input" style="width:100%" type="number" step="any" id="rdoC" value="0"></div>
        <div class="form-group"><label>Horas perdidas por equipamento</label><input class="select-input" style="width:100%" type="number" step="any" id="rdoE" value="0"></div></div>
        <div class="modal-footer"><button class="btn btn-primary" id="rdoS">Salvar RDO do dia</button></div>`;
      $$("#rdoT [data-c=pres]").forEach(i => i.oninput = () => { const h = $(`#rdoT [data-i="${i.dataset.i}"][data-c=hn]`); h.value = (+i.value || 0) * M.jornada; });
      $("#rdoS").onclick = async () => {
        if (ocupado) return; const data = $("#rdoD").value, q = $("#rdoQ").value; if (!data) return toast("Informe a data.", "warning"); if (q === "") return toast("Informe a quantidade executada (use 0 se não houve serviço).", "warning");
        const lm = eq.map((r, i) => { const g = c => $(`#rdoT [data-i="${i}"][data-c=${c}]`).value; return { data, id_atividade: id, funcao: r.codigo_recurso, efetivo_previsto: r.quantidade, efetivo_presente: g("pres"), horas_normais: g("hn"), horas_extras: g("he") }; });
        const erros = lm.flatMap(d => FM.validar("15_rdo_mao_de_obra", d, T).map(e => `${d.funcao}: ${e}`)); const lp = { data, id_atividade: id, quantidade_executada: q, ocorrencia: $("#rdoT [name=rdoO]").value, horas_perdidas_chuva: $("#rdoC").value || 0, horas_perdidas_equipamento: $("#rdoE").value || 0, horas_paradas_material: 0, hh_retrabalho: 0, observacao: "" };
        const e2 = FM.validar("16_rdo_producao", lp, T); const todos = erros.concat(e2);
        if (todos.length && !confirm("Atenção:\n\n" + todos.join("\n") + "\n\nSalvar mesmo assim?")) return;
        ocupado = true; try { const a1 = lm.length ? await Store.adicionar("15_rdo_mao_de_obra", lm, "manual") : { inseridas: 0, duplicadas: 0 }, a2 = await Store.adicionar("16_rdo_producao", [lp], "manual");
          toast(`RDO salvo: ${a1.inseridas} linhas de mão de obra, ${a2.inseridas} de produção` + (a1.duplicadas + a2.duplicadas ? ` (${a1.duplicadas + a2.duplicadas} já existiam)` : ""), "success"); await recarregar(true); } catch (e) { toast("Erro: " + e.message, "error"); } finally { ocupado = false; }
      };
    };
    box.querySelector("[name=rdoA]").onchange = montar;
  }

  /* ---------- importação ---------- */
  let QLOG = [];
  async function importar() {
    const log = $("#log"); log.textContent = ""; QLOG = []; const arqs = [...$("#fi").files]; if (!arqs.length) return toast("Escolha os arquivos CSV.", "warning");
    ocupado = true;
    try {
      for (const f of arqs.sort((a, b) => a.name.localeCompare(b.name))) {
        const t = f.name.replace(/\.csv$/i, "").toLowerCase(); if (!Store.TABELAS.includes(t)) { log.textContent += `✗ ${f.name}: nome não corresponde a nenhuma tabela do dossiê.\n`; continue; }
        const rows = CSV.toObjects(await f.text()), tr = FM.tratar(t, rows, T), r = await Store.adicionar(t, tr.linhas, "importacao");
        QLOG.push({ tabela: t, lidas: rows.length, ...r, log: tr.log });
        log.textContent += `✓ ${t}: ${rows.length} linhas lidas, ${r.inseridas} gravadas${r.duplicadas ? `, ${r.duplicadas} já existiam` : ""}${tr.log.length ? `, ${tr.log.length} correções` : ""}\n`;
        tr.log.slice(0, 5).forEach(x => { log.textContent += `    · ${x.regra}: ${x.detalhe.slice(0, 110)}\n`; });
      }
      await recarregar(true); toast("Importação concluída.", "success");
    } catch (e) { toast("Erro na importação: " + e.message, "error"); log.textContent += "Erro: " + e.message; } finally { ocupado = false; }
  }
  function baixarRelatorio() {
    if (!QLOG.length) return toast("Importe algum arquivo primeiro.", "warning");
    let md = `# Relatório de qualidade dos dados (importação)\n\nGerado em ${new Date().toISOString().slice(0, 16).replace("T", " ")} por ${Store.usuario}.\n\n| Tabela | Linhas lidas | Gravadas | Já existiam | Correções |\n|---|--:|--:|--:|--:|\n`;
    QLOG.forEach(q => { md += `| ${q.tabela} | ${q.lidas} | ${q.inseridas} | ${q.duplicadas} | ${q.log.length} |\n`; });
    QLOG.filter(q => q.log.length).forEach(q => { md += `\n## ${q.tabela}\n\n` + q.log.map(x => `- **${x.regra}**: ${x.detalhe}`).join("\n") + "\n"; });
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" })); a.download = "qualidade-dos-dados-importacao.md"; a.click();
  }
  async function carregarRepositorio() {
    if (!confirm("Gravar no banco os 30 arquivos tratados de dados/? Linhas que já existem são ignoradas.")) return; ocupado = true; const log = $("#log"); log.textContent = "";
    try { for (const t of Store.TABELAS) { const l = await Store.dadosDoRepositorio(t); if (!l.length) continue; const r = await Store.adicionar(t, l, "importacao"); log.textContent += `✓ ${t}: ${r.inseridas} gravadas, ${r.duplicadas} já existiam\n`; }
      await recarregar(true); toast("Dados do repositório carregados.", "success"); } catch (e) { toast("Erro: " + e.message, "error"); log.textContent += "Erro: " + e.message; } finally { ocupado = false; }
  }

  /* ---------- orquestração ---------- */
  function desenharTudo() {
    telaDashboard(); telaAvanco(); telaPPC(); telaEfetivo(); telaSuprimentos(); telaEquip(); telaQualidade();
    if (window.SEMANA) SEMANA.desenhar($("#semanaBox"), T, { esc, tab, chip, br, kpi }); // tela Semana de campo (js/semana.js)
    if ($("#section-m3d").classList.contains("active")) atualizar3D();
  }
  async function recarregar(manter) {
    try { T = await Store.carregar(); calcular(); desenharTudo(); if (manter) { desenharForm(); desenharRDO(); } } catch (e) { toast("Erro ao ler os dados: " + e.message, "error"); }
  }
  function irPara(sec) {
    $$(".page-section").forEach(s => s.classList.toggle("active", s.id === "section-" + sec)); $$(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.section === sec));
    $("#bcCurrent").textContent = ($(`.nav-item[data-section="${sec}"] .nav-text`) || {}).textContent || sec; $("#sidebar").classList.remove("open");
    if (sec === "m3d") setTimeout(atualizar3D, 30); window.scrollTo(0, 0);
  }

  async function iniciar() {
    $$(".nav-item").forEach(n => n.addEventListener("click", e => { e.preventDefault(); irPara(n.dataset.section); }));
    $("#sidebarToggle").onclick = () => $("#sidebar").classList.toggle("collapsed"); $("#mobileMenuBtn").onclick = () => $("#sidebar").classList.toggle("open");
    $("#themeToggle").onclick = () => { const h = document.documentElement; h.dataset.theme = h.dataset.theme === "dark" ? "light" : "dark"; if (M) desenharTudo(); };
    const st = await Store.iniciar();
    if (st.modo === "nuvem" && !st.usuario) return void (location.href = "login.html");
    $("#modoTxt").textContent = st.modo === "nuvem" ? "Banco na nuvem" : "Modo demonstração"; $("#uname").textContent = st.usuario || "Demonstração"; $("#av").textContent = (st.usuario || "D").slice(0, 2).toUpperCase();
    const ns = $("#nomeSel"), mostraNome = () => { if (Store.nome) { $("#uname").textContent = Store.nome; $("#av").textContent = Store.nome.slice(0, 2).toUpperCase(); } }; // quem lança (lancado_por)
    ns.innerHTML = `<option value="">— escolha —</option>` + Store.EQUIPE.map(n => `<option${n === Store.nome ? " selected" : ""}>${esc(n)}</option>`).join("");
    ns.onchange = () => { Store.nome = ns.value; mostraNome(); if (Store.nome) toast(`Lançamentos vão sair como ${Store.nome}.`, "success"); }; mostraNome();
    $("#logoutBtn").onclick = () => Store.sair(); if (st.modo !== "nuvem") $("#logoutBtn").style.display = "none"; else $("#br").style.display = "";
    const dt = $("#dt"); dt.value = D; dt.onchange = () => { if (!dt.value) return; D = dt.value; calcular(); desenharTudo(); desenharForm(); };
    $$("[data-dt]").forEach(b => b.onclick = () => { D = b.dataset.dt; dt.value = D; calcular(); desenharTudo(); });
    $("#refreshBtn").onclick = () => recarregar(true);
    ["shiftDu", "margemDu", "margemF03", "alertaDu"].forEach(i => { $("#" + i).onchange = () => { R.CO = P.compras(M, D, opcoesCompras()); telaSuprimentos(); }; });
    $("#bi").onclick = importar; $("#bd").onclick = baixarRelatorio; $("#br").onclick = carregarRepositorio; $("#play3").onclick = play3; $("#sl3").oninput = atualizar3D;
    $("#lt").innerHTML = Object.entries(FM.FORMS).map(([k, v]) => `<option value="${k}">${esc(v.titulo)}</option>`).join(""); $("#lt").onchange = desenharForm;
    $("#margemDu").value = CFG.MARGEM_DU; $("#margemF03").value = CFG.MARGEM_F03_DU; $("#alertaDu").value = CFG.ALERTA_DU;
    try { T = await Store.carregar(); } catch (e) { return toast("Erro ao ler o banco: " + e.message, "error"); }
    if (!T["03_atividades"] || !T["03_atividades"].length) { toast(st.modo === "nuvem" ? "Banco vazio. Vá em Importar CSV e use 'Carregar dados tratados do repositório'." : "Não achei os CSV em dados/.", "warning"); irPara("importar"); return; }
    calcular(); desenharTudo(); desenharForm(); desenharRDO(); tempoReal();
  }
  // Tempo real: junta os eventos de ~1 s (um RDO grava várias linhas), recarrega uma vez e avisa quem lançou.
  function tempoReal() {
    let fila = [], tm = null;
    Store.assinar(ev => { fila.push(ev); clearTimeout(tm); tm = setTimeout(async () => {
      const lote = fila; fila = []; if (!ocupado) await recarregar(true);
      [...new Set(lote.filter(e => e.tipo === "INSERT" && !e.meu).map(e => e.por || "alguém"))].forEach(n => toast(`Novo lançamento de ${n}`, "info"));
    }, 1000); });
  }
  document.addEventListener("DOMContentLoaded", iniciar);
})();

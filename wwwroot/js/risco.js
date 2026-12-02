/* Chance de entregar no prazo (onda 4, 01/12/2026) — simulação de Monte Carlo sobre a rede atualizada. Chave RECURSOS.risco.
 * Ideia (a mesma das ferramentas de risco de prazo do mercado, como a nPlan): cada tarefa que falta pode durar menos ou mais que o
 * plano. Sorteamos 2.000 obras possíveis e contamos em quantas a entrega cai até o prazo do contrato.
 * Premissas (PERT triangular, documentadas na tela):
 *   tarefa não iniciada: duração do plano × [0,85 ; 1,00 ; 1,60]  (mínimo ; mais provável ; máximo)
 *   tarefa em andamento: o que falta no ritmo real × [0,80 ; 1,00 ; 1,40]
 *   concluída: datas reais. Mesma rede (tabela 04) e mesmo ponto de partida da previsão do painel (PCP.previsao).
 * Sorteio com semente fixa: o resultado não muda a cada recarga. Não altera o calc.js; só usa funções públicas dele.
 */
(function (root) {
  "use strict";
  const FAIXA_PADRAO = [0.85, 1.0, 1.6], FAIXA_ANDAMENTO = [0.85, 1.0, 1.25];
  const semente = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tri = (u, a, c, b) => { const f = (c - a) / (b - a); return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c)); };

  // P = calc.js (PCP); devolve a distribuição do término em dias úteis do projeto
  function simular(M, P, D, opt = {}) {
    const n = opt.n || 2000, rnd = semente(opt.semente || 20261113), base = opt.base || P.previsao(M, D), duHoje = M.duDeData(D);
    const ids = M.acts.map(a => a.id), fins = new Array(n), conta = {}; ids.forEach(id => { conta[id] = 0; });
    // calibração pela própria obra (como as ferramentas que aprendem com o histórico): duração real ÷ planejada das tarefas já concluídas
    const razoes = ids.filter(id => base.by[id].estado === "concluída").map(id => (base.by[id].ef - base.by[id].es + 1) / M.A[id].dur).sort((a, b) => a - b);
    const FAIXA_NOVA = razoes.length >= 3 ? [razoes[0], razoes[Math.floor(razoes.length / 2)], razoes[razoes.length - 1]] : FAIXA_PADRAO;
    if (FAIXA_NOVA[2] - FAIXA_NOVA[0] < 0.05) FAIXA_NOVA[2] = FAIXA_NOVA[0] + 0.05;
    for (let k = 0; k < n; k++) {
      const dur = {}, es = {}, ef = {}, quem = {};
      ids.forEach(id => { const b = base.by[id];
        if (b.estado === "concluída") dur[id] = null;
        else if (b.estado === "em andamento") dur[id] = Math.max(1, Math.round(Math.max(1, b.ef - duHoje) * tri(rnd(), ...FAIXA_ANDAMENTO)));
        else dur[id] = Math.max(1, Math.round((b.ef - b.es + 1 || M.A[id].dur) * tri(rnd(), ...FAIXA_NOVA))); });
      const calc = id => {
        if (ef[id] != null) return; const b = base.by[id];
        if (b.estado === "concluída") { es[id] = b.es; ef[id] = b.ef; return; }
        if (b.estado === "em andamento") { es[id] = b.es; ef[id] = duHoje + dur[id]; return; }
        let v = opt.piso ? Math.max(duHoje + 1, b.es) : duHoje + 1, q = null; // piso = início já empurrado pelo limite de pessoas do canteiro (cenários)
        M.preds[id].forEach(d => { calc(d.p); const t = d.tipo === "TI" ? ef[d.p] + 1 + d.lag : es[d.p] + d.lag; if (t > v) { v = t; q = d.p; } });
        es[id] = v; quem[id] = q; ef[id] = v + dur[id] - 1;
      };
      ids.forEach(calc);
      let fim = -Infinity, ult = null; ids.forEach(id => { if (ef[id] > fim) { fim = ef[id]; ult = id; } });
      fins[k] = fim;
      // cadeia que decidiu o término nesta simulação (quem empurrou quem)
      for (let id = ult, guarda = 0; id && guarda < 200; id = quem[id], guarda++) if (base.by[id].estado !== "concluída") conta[id]++;
    }
    fins.sort((a, b) => a - b);
    const q = p => fins[Math.min(n - 1, Math.floor(p * n))], duContrato = base.duContrato;
    const dentro = fins.filter(f => f <= duContrato).length;
    // histograma por semana (5 dias úteis); as semanas começam a contar do dia seguinte ao contrato, para o prazo cair exatamente entre duas barras
    const ref = duContrato + 1, hist = {}; fins.forEach(f => { const s = ref + Math.floor((f - ref) / 5) * 5; hist[s] = (hist[s] || 0) + 1; });
    const semanas = Object.keys(hist).map(Number).sort((a, b) => a - b).map(s => ({ du: s, data: M.dataDeDu(s), n: hist[s], noPrazo: s + 4 <= duContrato }));
    const seguram = ids.filter(id => conta[id] > 0).map(id => ({ id, nome: M.A[id].nome, pct: conta[id] / n })).sort((a, b) => b.pct - a.pct).slice(0, 5);
    return { n, chance: dentro / n, duContrato, dataContrato: M.dataDeDu(duContrato), p50: q(0.5), p80: q(0.8), p90: q(0.9),
      dataP50: M.dataDeDu(q(0.5)), dataP80: M.dataDeDu(q(0.8)), dataP90: M.dataDeDu(q(0.9)), previsaoPainel: base.dataFim, semanas, seguram,
      premissas: { faixaNova: FAIXA_NOVA, faixaAndamento: FAIXA_ANDAMENTO, concluidasUsadas: razoes.length } };
  }

  root.RISCO = { simular };
  if (typeof module !== "undefined" && module.exports) module.exports = root.RISCO;

  // ---------- tela: cartão dentro de "Simulações de prazo" (vaga aberta pelo cenarios-simples.js) ----------
  if (typeof document === "undefined" || !(root.RECURSOS && root.RECURSOS.risco)) return;
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let memo = { chave: null, r0: null, rM: null }, graf = null;
  // nunca mostrar 100% ou 0% sem ser literalmente todas ou nenhuma simulação
  const pctDe = x => (x >= 1 ? 100 : x <= 0 ? 0 : Math.min(99, Math.max(1, Math.round(100 * x))));
  const st = p => (p >= 70 ? "ok" : p >= 40 ? "atencao" : "critico");
  const kpi = (rot, val, det, s) => `<div class="lc-kpi"><div class="lc-kpi-rot">${rot}</div><div class="lc-kpi-val${s ? " " + s : ""}">${val}</div><div class="lc-kpi-det">${det || ""}</div></div>`;
  function cartao(det) {
    const ctx = det && det.ctx, vaga = document.getElementById("cenVagaRisco"); if (!vaga || !ctx || !ctx.M) return;
    const melhor = det.melhor, nomeM = melhor ? melhor.c.nome : null;
    const chave = ctx.D + "|" + ctx.M.acts.length + "|" + (ctx.R && ctx.R.PV ? ctx.R.PV.fim : "") + "|" + (melhor ? melhor.c.id + melhor.r.fim : "");
    if (memo.chave !== chave) memo = { chave, r0: simular(ctx.M, ctx.P, ctx.D, { base: ctx.R && ctx.R.PV }), rM: melhor && melhor.c.id !== "S0" ? simular(ctx.M, ctx.P, ctx.D, { base: melhor.r.nivelada, piso: true }) : null };
    const r0 = memo.r0, rM = memo.rM, p0 = pctDe(r0.chance), pM = rM ? pctDe(rM.chance) : null;
    vaga.innerHTML = `<section class="lc-secao"><div class="lc-secao-cab"><h2>Chance de cumprir o contrato</h2><span class="lc-desc">Simulação de Monte Carlo · ${r0.n.toLocaleString("pt-BR")} sorteios · prazo ${dbr(r0.dataContrato)}</span></div>
      <div class="lc-corpo rk-grade">
        <div class="rk-kpis">
          ${kpi("Seguindo como está", p0 + "%", `provável ${dbr(r0.dataP50)} · 80% de segurança ${dbr(r0.dataP80)}`, st(p0))}
          ${rM ? kpi(`Com ${esc(nomeM)}`, pM + "%", `provável ${dbr(rM.dataP50)} · 80% de segurança ${dbr(rM.dataP80)}`, st(pM)) : ""}
          ${r0.seguram.length ? `<div class="rk-seg"><div class="lc-kpi-rot">Tarefas que mais seguram a entrega</div><table class="lc-tabela"><tbody>${r0.seguram.slice(0, 3).map(s => `<tr><td><b>${esc(s.id)}</b> ${esc(s.nome)}</td><td class="num">${Math.round(100 * s.pct)}%</td></tr>`).join("")}</tbody></table></div>` : ""}
        </div>
        <div class="rk-graf-col"><div class="lc-kpi-rot">Semana de término nas simulações</div><div class="rk-graf"><canvas id="rkGraf"></canvas></div></div>
      </div>
      <p class="lc-nota">Cada tarefa que falta dura de ${Math.round(100 * r0.premissas.faixaNova[0])}% a ${Math.round(100 * r0.premissas.faixaNova[2])}% do planejado (mais provável ${Math.round(100 * r0.premissas.faixaNova[1])}%), a mesma variação das ${r0.premissas.concluidasUsadas} tarefas já concluídas desta obra; em andamento, o que falta varia de 85% a 125% no ritmo real. Mesma rede de atividades da previsão.</p></section>`;
    if (root.Chart) { if (graf) graf.destroy();
      const escuro = document.documentElement.getAttribute("data-theme") === "dark", cTxt = escuro ? "#7c8591" : "#68707a", cGrade = escuro ? "#2a323c" : "#e4e4e0";
      const todas = [...new Set(r0.semanas.map(s => s.du).concat(rM ? rM.semanas.map(s => s.du) : []))].sort((a, b) => a - b);
      const serie = r => todas.map(du => { const s = r.semanas.find(x => x.du === du); return s ? s.n : 0; });
      const ds = [{ label: "Seguindo como está", data: serie(r0), backgroundColor: escuro ? "#e5534b" : "#b42318", barPercentage: .9, categoryPercentage: .7 }];
      if (rM) ds.push({ label: `Com ${nomeM}`, data: serie(rM), backgroundColor: escuro ? "#e6e8eb" : "#1f2a37", barPercentage: .9, categoryPercentage: .7 });
      const cc = r0.duContrato, linha = { id: "rkContrato", afterDatasetsDraw(ch) { const x = ch.scales.x, a = ch.chartArea, g = ch.ctx; const i = todas.findIndex(du => du + 4 > cc); if (i < 0) return;
        const px = i === 0 ? a.left : (x.getPixelForValue(i - 1) + x.getPixelForValue(i)) / 2; g.save(); g.strokeStyle = escuro ? "#e5534b" : "#b42318"; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(px, a.top); g.lineTo(px, a.bottom); g.stroke(); g.setLineDash([]);
        g.fillStyle = g.strokeStyle; g.font = "500 11px 'IBM Plex Sans', Inter, sans-serif"; g.textAlign = "left"; g.fillText("prazo do contrato", px + 4, a.top + 10); g.restore(); } };
      graf = new root.Chart(document.getElementById("rkGraf"), { type: "bar", plugins: [linha], data: { labels: todas.map(du => dbr(ctx.M.dataDeDu(du))), datasets: ds },
        options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { position: "top", align: "end", labels: { boxWidth: 10, boxHeight: 2, color: cTxt, font: { size: 12 } } }, tooltip: { callbacks: { title: it => `Semana de ${it[0].label}`, label: c => `${c.dataset.label}: ${c.raw} de ${r0.n} (${(100 * c.raw / r0.n).toFixed(1).replace(".", ",")}%)` } } },
          scales: { x: { ticks: { maxTicksLimit: 8, color: cTxt }, grid: { display: false } }, y: { ticks: { precision: 0, color: cTxt }, grid: { color: cGrade } } } } }); }
  }
  document.addEventListener("cenarios:pronto", e => cartao(e.detail));
  const s = document.createElement("style");
  s.textContent = `.rk-grade{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:16px;align-items:start}
    .rk-kpis{display:flex;flex-direction:column;gap:12px}.rk-seg .lc-tabela td{height:30px;font-size:13px;padding:0 8px}.rk-seg .lc-kpi-rot{margin-bottom:4px}
    .rk-graf-col{min-width:0}.rk-graf{height:240px;margin-top:4px}
    @media(max-width:1000px){.rk-grade{grid-template-columns:1fr}}`;
  document.head.appendChild(s);
})(typeof window !== "undefined" ? window : globalThis);

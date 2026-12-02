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
    // histograma por semana (5 dias úteis)
    const hist = {}; fins.forEach(f => { const s = Math.floor(f / 5) * 5; hist[s] = (hist[s] || 0) + 1; });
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
  const corDe = p => (p >= 70 ? "#16a34a" : p >= 40 ? "#f59e0b" : "#dc2626");
  const gauge = (r, titulo, sub) => { const p = pctDe(r.chance), c = corDe(p);
    return `<div class="rk-col"><div class="rk-tit">${titulo}</div><div class="rk-gauge" style="--p:${p};--c:${c}"><div><b>${p}%</b><small>de chance</small></div></div>
      <div class="rk-sub">${sub}</div><div class="rk-datas"><span>🎯 mais provável <b>${dbr(r.dataP50)}</b></span><span>🛡️ 80% de segurança <b>${dbr(r.dataP80)}</b></span></div></div>`; };
  function cartao(det) {
    const ctx = det && det.ctx, vaga = document.getElementById("cenVagaRisco"); if (!vaga || !ctx || !ctx.M) return;
    const melhor = det.melhor, nomeM = melhor ? (((root.CENSIMPLES && root.CENSIMPLES.AMIGO[melhor.c.id]) || {}).nome || melhor.c.nome) : null;
    const chave = ctx.D + "|" + ctx.M.acts.length + "|" + (ctx.R && ctx.R.PV ? ctx.R.PV.fim : "") + "|" + (melhor ? melhor.c.id + melhor.r.fim : "");
    if (memo.chave !== chave) memo = { chave, r0: simular(ctx.M, ctx.P, ctx.D, { base: ctx.R && ctx.R.PV }), rM: melhor && melhor.c.id !== "S0" ? simular(ctx.M, ctx.P, ctx.D, { base: melhor.r.nivelada, piso: true }) : null };
    const r0 = memo.r0, rM = memo.rM, p0 = pctDe(r0.chance), pM = rM ? pctDe(rM.chance) : null;
    const frase = rM ? (pM - p0 >= 30 ? `Sem ação, a chance de cumprir o contrato é de ${p0}%. Com a recomendação da Lume, sobe para ${pM}%.` : `Sem ação: ${p0}%. Com a recomendação: ${pM}%.`) : `Seguindo como está: ${p0}% de chance.`;
    vaga.innerHTML = `<div class="card glass rk-card"><div class="card-header"><h3>🎲 Qual a chance de entregar até o prazo do contrato (${dbr(r0.dataContrato)})?</h3></div>
      <p class="rk-frase">${frase}</p>
      <div class="rk-corpo">
        ${gauge(r0, "🐢 Seguindo como está", "")}
        ${rM ? gauge(rM, `💡 Com a recomendação · ${esc(nomeM)}`, "") : ""}
        <div class="rk-graf-col"><div class="rk-tit">Em que semana a obra termina nas ${r0.n.toLocaleString("pt-BR")} simulações</div><div class="rk-graf"><canvas id="rkGraf"></canvas></div>
          <p class="rk-leg"><span class="bom">■</span> até o prazo &nbsp; <span class="ruim">■</span> depois do prazo · ${rM ? "barras cheias = com a recomendação; claras = seguindo como está" : ""}</p></div>
      </div>
      ${r0.seguram.length ? `<p class="rk-seg">As tarefas que mais seguram a entrega hoje: ${r0.seguram.slice(0, 3).map(s => `<b>${esc(s.id)}</b> ${esc(s.nome)}`).join(" · ")}.</p>` : ""}
      <p class="rk-nota">Como foi feito: simulamos a obra ${r0.n.toLocaleString("pt-BR")} vezes (método de Monte Carlo) sobre a mesma rede de atividades da previsão. Em cada simulação, cada tarefa que falta dura um pouco menos ou um pouco mais que o planejado, na mesma proporção em que as ${r0.premissas.concluidasUsadas} tarefas já concluídas desta obra variaram (de ${Math.round(100 * r0.premissas.faixaNova[0])}% a ${Math.round(100 * r0.premissas.faixaNova[2])}% do plano; o mais comum, ${Math.round(100 * r0.premissas.faixaNova[1])}%). Tarefas em andamento: o que falta, no ritmo real, de 85% a 125%.</p></div>`;
    if (root.Chart) { if (graf) graf.destroy();
      const todas = [...new Set(r0.semanas.map(s => s.du).concat(rM ? rM.semanas.map(s => s.du) : []))].sort((a, b) => a - b);
      const serie = r => todas.map(du => { const s = r.semanas.find(x => x.du === du); return s ? s.n : 0; }), noPrazo = du => du + 4 <= r0.duContrato;
      const ds = [{ label: "Seguindo como está", data: serie(r0), backgroundColor: todas.map(du => noPrazo(du) ? "rgba(22,163,74,.35)" : "rgba(220,38,38,.35)"), borderRadius: 3 }];
      if (rM) ds.push({ label: "Com a recomendação", data: serie(rM), backgroundColor: todas.map(du => noPrazo(du) ? "rgba(22,163,74,.9)" : "rgba(220,38,38,.9)"), borderRadius: 3 });
      graf = new root.Chart(document.getElementById("rkGraf"), { type: "bar", data: { labels: todas.map(du => dbr(ctx.M.dataDeDu(du))), datasets: ds },
        options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { title: it => `Semana de ${it[0].label}`, label: c => `${c.dataset.label}: ${c.raw} de ${r0.n} simulações (${(100 * c.raw / r0.n).toFixed(1).replace(".", ",")}%)` } } },
          scales: { x: { ticks: { maxTicksLimit: 8 } }, y: { ticks: { precision: 0 } } } } }); }
  }
  document.addEventListener("cenarios:pronto", e => cartao(e.detail));
  const s = document.createElement("style");
  s.textContent = `.rk-card{padding:0}.rk-corpo{display:grid;grid-template-columns:repeat(2,minmax(200px,260px)) minmax(0,1fr);gap:20px;align-items:start;padding:4px 20px 4px}.rk-col{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}.rk-tit{font-size:13px;font-weight:600}.rk-graf-col{min-width:0}.rk-leg{margin:4px 0 0;font-size:11.5px;color:var(--text-secondary)}.rk-leg .bom{color:#16a34a}.rk-leg .ruim{color:#dc2626}
    .rk-gauge{width:160px;height:160px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p)*1%),var(--surface-2) 0);display:flex;align-items:center;justify-content:center;position:relative}
    .rk-gauge::before{content:"";position:absolute;inset:18px;border-radius:50%;background:var(--surface)}
    .rk-gauge div{position:relative;text-align:center;display:flex;flex-direction:column}.rk-gauge b{font-size:38px;line-height:1}.rk-gauge small{font-size:12px;color:var(--text-secondary)}
    .rk-frase{margin:0;padding:0 20px 8px;font-size:15px;font-weight:600}
    .rk-datas{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.rk-datas span{background:var(--surface-2);border-radius:8px;padding:6px 10px;font-size:13px}
    .rk-seg{margin:6px 0 0;padding:0 20px;font-size:13px;color:var(--text-secondary)}.rk-graf{height:200px}
    .rk-nota{margin:0;padding:6px 20px 14px;font-size:11.5px;color:var(--text-tertiary)}
    @media(max-width:1100px){.rk-corpo{grid-template-columns:1fr 1fr}.rk-graf-col{grid-column:1/-1}}`;
  document.head.appendChild(s);
})(typeof window !== "undefined" ? window : globalThis);

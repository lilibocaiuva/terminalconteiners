/* Interatividade (onda 4, 01/12/2026). Só entra com RECURSOS.interativo = true em config.js.
 * 1) Gráficos: passar o mouse em qualquer ponto mostra todas as séries da semana (modo "index", como a Curva S do projeto da cerâmica),
 *    com uma linha vertical guia. Na Curva S: valores em R$, IDP e IDC da semana e a linha da data de status.
 * 2) Cards (KPIs): clicar abre um painel com a explicação, a fórmula, a evolução semana a semana e o atalho para a tela do assunto.
 * Não altera o app.js nem o calc.js: lê os cálculos que o app entrega ao Copiloto (COPILOTO.atualizar) e usa funções públicas do calc.js.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.interativo) || !root.Chart) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const br = (n, c = 2) => (isFinite(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }) : "–");
  const pct = v => (isFinite(v) ? br(100 * v, 1) + "%" : "–");
  const mi = v => (isFinite(v) ? "R$ " + br(v / 1e6, 2) + " mi" : "–");
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  // ---------- 1) gráficos ----------
  const C = root.Chart, padraoLabel = ctx => `${ctx.dataset.label || ""}: ${ctx.formattedValue}`;
  C.defaults.interaction = { mode: "index", intersect: false, axis: "x" };
  C.defaults.hover = Object.assign({}, C.defaults.hover, { mode: "index", intersect: false });
  const cb = C.defaults.plugins.tooltip.callbacks;
  cb.title = items => { if (!items.length) return ""; const id = items[0].chart.canvas.id; return id === "cS" ? `Semana até ${items[0].label}` : items[0].label; };
  cb.label = ctx => {
    if (ctx.raw == null) return null; // série sem valor nesta semana (ex.: VA e CR depois da data de status)
    return ctx.chart.canvas.id === "cS" || ctx.chart.canvas.id === "ivTend" && ctx.chart.$moeda ? `${ctx.dataset.label}: ${mi(ctx.raw)}` : padraoLabel(ctx);
  };
  cb.footer = items => {
    if (!items.length || items[0].chart.canvas.id !== "cS") return "";
    const v = {}; items.forEach(i => { v[i.datasetIndex] = i.raw; });
    if (v[1] == null) return "Semana futura: só o planejado (VP).";
    const idp = v[0] ? v[1] / v[0] : NaN, idc = v[2] ? v[1] / v[2] : NaN;
    return [`IDP = VA ÷ VP = ${br(idp)} ${idp >= 1 ? "(no prazo)" : "(atrasado)"}`, `IDC = VA ÷ CR = ${br(idc)} ${idc >= 1 ? "(dentro do custo)" : "(acima do custo)"}`];
  };
  // rodapé da dica na cor do texto da dica (o padrão do Chart.js é branco e sumia no tema escuro, inclusive no Cronograma)
  C.defaults.plugins.tooltip.footerColor = () => cssv("--tip-text") || "#F9FAFB";

  // a fonte chega depois do primeiro desenho; sem refazer a medida, a legenda podia cortar o último item
  if (document.fonts && document.fonts.load) Promise.all(["12px 'IBM Plex Sans'", "12px Inter"].map(x => document.fonts.load(x).catch(() => null))).then(() => document.fonts.ready).then(() => setTimeout(() => Object.values(C.instances).forEach(g => g.update("none")), 300));
  // Curva S (02/12): os valores saem de cima das linhas e vão para uma faixa fixa acima do gráfico; a escala abre até a data de status + 2 semanas
  let inteira = false;
  const ultimoVA = ch => { const d = ch.data.datasets[1].data; let i = d.length - 1; while (i >= 0 && d[i] == null) i--; return i; };
  function faixaCurva(ch, i) {
    const wrap = ch.canvas.closest(".chart-wrap"); if (!wrap) return;
    let el = document.getElementById("ivFaixa");
    if (!el) {
      el = document.createElement("div"); el.id = "ivFaixa"; el.innerHTML = '<div class="ivf-v"></div><div class="seg" role="group" aria-label="Período da Curva S"><button class="btn btn-xs" type="button" data-p="0">Até hoje</button><button class="btn btn-xs" type="button" data-p="1">Obra inteira</button></div>';
      wrap.parentNode.insertBefore(el, wrap);
      el.querySelectorAll("[data-p]").forEach(b => (b.onclick = () => { inteira = b.dataset.p === "1"; const g = C.getChart("cS"); if (!g) return; const x = g.config.options.scales.x; if (inteira) delete x.max; else x.max = Math.min(g.data.labels.length - 1, ultimoVA(g) + 2); g.update(); faixaCurva(g, null); }));
    }
    el.querySelectorAll("[data-p]").forEach(b => { const on = (b.dataset.p === "1") === inteira; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const v = el.querySelector(".ivf-v");
    if (i == null) { v.innerHTML = '<span class="ivf-d">Passe o mouse na curva para ver os valores de cada semana</span>'; return; }
    const [vp, va, cr] = ch.data.datasets.map(d => d.data[i]), item = (n, x, r) => `<span><small>${n}</small><b class="${r || ""}">${x}</b></span>`;
    v.innerHTML = item("Semana até", esc(ch.data.labels[i])) + item("Planejado", mi(vp)) + (va == null ? '<span class="ivf-d">semana futura: só o planejado</span>'
      : item("Agregado", mi(va)) + item("Custo real", mi(cr)) + item("IDP", br(va / vp), va / vp >= 1 ? "ok" : "ruim") + item("IDC", br(va / cr), va / cr >= 1 ? "ok" : "ruim"));
  }
  C.register({ id: "ivCurva",
    beforeInit(ch) {
      if (!ch.canvas || ch.canvas.id !== "cS" || !ch.config.data.datasets[1]) return;
      const o = ch.config.options; o.plugins = o.plugins || {}; o.scales = o.scales || {}; o.scales.x = o.scales.x || {};
      if (!inteira) o.scales.x.max = Math.min(ch.config.data.labels.length - 1, ultimoVA(ch.config) + 2);
      o.plugins.tooltip = { enabled: false, external: ({ chart, tooltip }) => faixaCurva(chart, tooltip.opacity && tooltip.dataPoints && tooltip.dataPoints.length ? tooltip.dataPoints[0].dataIndex : null) };
    },
    afterInit(ch) { if (ch.canvas && ch.canvas.id === "cS") faixaCurva(ch, null); } });
  // Pareto do Planejamento semanal (cPa): sem yAxisID, o Chart.js jogava as barras no eixo de 0 a 100% e elas quase sumiam
  C.register({ id: "ivPareto", beforeInit(ch) { const d = ch.canvas && ch.canvas.id === "cPa" && ch.config.data.datasets[0]; if (d && !d.yAxisID) d.yAxisID = "y"; } });
  C.register({
    id: "ivGuia",
    afterDatasetsDraw(chart) {
      const a = chart.tooltip && chart.tooltip.getActiveElements ? chart.tooltip.getActiveElements() : [];
      const ca = chart.chartArea, g = chart.ctx; if (!ca) return;
      // Curva S: linha da data de status = última semana com VA
      if (chart.canvas.id === "cS" && chart.data.datasets[1]) {
        const d = chart.data.datasets[1].data; let i = d.length - 1; while (i >= 0 && d[i] == null) i--;
        const x = i >= 0 ? chart.scales.x.getPixelForValue(i) : null;
        if (x != null) { g.save(); g.strokeStyle = cssv("--text-tertiary") || "#94a3b8"; g.setLineDash([2, 4]); g.lineWidth = 1; g.beginPath(); g.moveTo(x, ca.top); g.lineTo(x, ca.bottom); g.stroke();
          g.setLineDash([]); g.fillStyle = cssv("--text-tertiary") || "#94a3b8"; g.font = "11px Inter, system-ui, sans-serif"; g.textAlign = "right"; g.fillText("data de status", x - 4, ca.top + 12); g.restore(); }
      }
      if (!a.length || chart.options.indexAxis === "y" || !["line", "bar"].includes(chart.config.type) && !chart.data.datasets.some(ds => ds.type === "line")) return;
      const x = a[0].element.x; g.save(); g.strokeStyle = cssv("--border-2") || "rgba(100,116,139,.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, ca.top); g.lineTo(x, ca.bottom); g.stroke(); g.restore();
    }
  });

  // ---------- 2) cards ----------
  let ctx = null, cache = {};
  if (root.COPILOTO && root.COPILOTO.atualizar) { const orig = root.COPILOTO.atualizar; root.COPILOTO.atualizar = novo => { ctx = novo; cache = {}; return orig(novo); }; }
  const semanas = () => { const { M, P, D } = ctx, out = []; for (let d = M.dataDeDu(1); d <= D; d = P.addDias(d, 7)) out.push(d); if (out[out.length - 1] !== D) out.push(D); return out; };
  const evms = () => cache.evm || (cache.evm = semanas().map(d => ({ d, e: ctx.P.evm(ctx.M, d) })));
  const prevs = () => cache.prev || (cache.prev = semanas().map(d => ({ d, p: ctx.P.previsao(ctx.M, d) })));
  // cada card: explicação da fórmula, tela de destino e a série para o gráfico de evolução
  const CARDS = [
    { t: "Término previsto", tela: "cenarios", f: "Rede de atividades (caminho crítico) refeita com o avanço real da data; atraso = término previsto − prazo do contrato, em dias úteis.",
      serie: () => ({ lab: prevs().map(x => x.d), ds: [["Atraso previsto (dias úteis)", prevs().map(x => x.p.atrasoContrato)]], eixo: v => v + " du" }) },
    { t: "Avanço físico", tela: "avanco", f: "Avanço físico = Σ (avanço de cada atividade × orçamento dela) ÷ orçamento total (BAC).",
      serie: () => ({ lab: evms().map(x => x.d), ds: [["Real", evms().map(x => 100 * x.e.avancoReal)], ["Previsto", evms().map(x => 100 * x.e.avancoPlan)]], eixo: v => v + "%" }) },
    { t: "IDP", tela: "avanco", f: "IDP = VA ÷ VP. Acima de 1,00 = adiantado; abaixo = atrasado.",
      serie: () => ({ lab: evms().map(x => x.d), ds: [["IDP", evms().map(x => x.e.idp)], ["Referência 1,00", evms().map(() => 1)]] }) },
    { t: "IDC", tela: "avanco", f: "IDC = VA ÷ CR. Acima de 1,00 = gastando menos que o previsto para o que foi feito.",
      serie: () => ({ lab: evms().map(x => x.d), ds: [["IDC", evms().map(x => x.e.idc)], ["Referência 1,00", evms().map(() => 1)]] }) },
    { t: "PPC", tela: "planejamento", f: "PPC = pacotes concluídos ÷ pacotes prometidos na semana (Last Planner). Meta do projeto na tabela de parâmetros.",
      serie: () => { const Q = ctx.R.PPC; return { lab: Q.semanas.map(w => w.ini || w.semana), ds: [["PPC da semana", Q.semanas.map(w => 100 * w.ppc)], ["Acumulado", Q.semanas.map(w => 100 * w.acum)], ["Meta", Q.semanas.map(() => 100 * Q.meta)]], eixo: v => v + "%", semData: true }; } },
    { t: "Pedidos atrasados", tela: "suprimentos", f: "Pedidos em aberto cuja data prometida pelo fornecedor já passou (tabelas 18 e 19).", lista: () => ctx.R.CO.atrasados.slice(0, 8).map(p => `${esc(p.id)} · ${esc(p.mat)} · fornecedor ${esc(p.forn)} · ${p.atraso} dias de atraso`) },
    { t: "VP", tela: "avanco", f: "VP = quanto deveria estar feito até a data, a preço do orçamento.", moeda: true, serie: () => ({ lab: evms().map(x => x.d), ds: [["VP", evms().map(x => x.e.vp)]] }) },
    { t: "VA", tela: "avanco", f: "VA = avanço físico × orçamento (o que foi feito, a preço do orçamento).", moeda: true, serie: () => ({ lab: evms().map(x => x.d), ds: [["VA", evms().map(x => x.e.va)], ["VP", evms().map(x => x.e.vp)]] }) },
    { t: "CR", tela: "avanco", f: "CR = custo direto apropriado até a data (tabela 20, sem INDIRETO).", moeda: true, serie: () => ({ lab: evms().map(x => x.d), ds: [["CR", evms().map(x => x.e.cr)], ["VA", evms().map(x => x.e.va)]] }) },
    { t: "Custo final estimado", tela: "avanco", f: "EAC = orçamento ÷ IDC (custo no término se o ritmo de custo continuar o mesmo).", moeda: true,
      serie: () => ({ lab: evms().map(x => x.d), ds: [["EAC (estimativa no término)", evms().map(x => x.e.eac)], ["Orçamento (BAC)", evms().map(x => x.e.bac)]] }) },
    { t: "Multa projetada", tela: "cenarios", f: "Multa = dias úteis de atraso previsto × multa diária do contrato (tabela de parâmetros).", moeda: true,
      serie: () => ({ lab: prevs().map(x => x.d), ds: [["Multa projetada", prevs().map(x => x.p.atrasoContrato > 0 ? x.p.multa : 0)]] }) }
  ];
  const achar = t => CARDS.find(c => t.startsWith(c.t) || t.includes(c.t));
  const NOMES = { cenarios: "Simulações de prazo", avanco: "Avanço e produtividade", planejamento: "Planejamento semanal", suprimentos: "Suprimentos" };

  function painel() {
    let p = $("#ivPainel"); if (p) return p;
    p = document.createElement("aside"); p.id = "ivPainel"; p.setAttribute("aria-hidden", "true"); p.innerHTML = '<div class="ivFundo"></div><div class="ivCaixa" role="dialog" aria-modal="true" aria-labelledby="ivTit"></div>';
    document.body.appendChild(p); p.querySelector(".ivFundo").onclick = fechar;
    document.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
    return p;
  }
  function fechar() { const p = $("#ivPainel"); if (!p) return; p.classList.remove("aberto"); p.setAttribute("aria-hidden", "true"); const g = C.getChart("ivTend"); if (g) g.destroy(); }

  function abrir(card) {
    if (!ctx) return;
    const tit = (card.querySelector(".kpi-label").childNodes[0] || {}).textContent || "", t = tit.trim(), def = achar(t);
    const valor = card.querySelector(".kpi-value").innerHTML, delta = card.querySelector(".kpi-delta"), dica = card.querySelector(".dica");
    const p = painel(), cx = p.querySelector(".ivCaixa");
    cx.innerHTML = `<div class="ivTopo"><h3 id="ivTit">${esc(t)}</h3><button class="btn btn-ghost btn-xs" type="button" id="ivFechar" aria-label="Fechar">✕</button></div>
      <div class="ivValor">${valor}</div><div class="kpi-delta ${delta ? delta.className.replace("kpi-delta", "").trim() : ""}">${delta ? delta.innerHTML : ""}</div>
      ${dica ? `<p class="ivTexto">${esc(dica.dataset.tip)}</p>` : ""}
      ${def ? `<div class="ivFormula"><b>Como é calculado</b><br>${esc(def.f)}</div>` : ""}
      ${def && def.serie ? `<div class="ivRot">Evolução até ${dbr(ctx.D)} <small>· passe o mouse no gráfico</small></div><div class="ivGraf"><canvas id="ivTend"></canvas></div>` : ""}
      ${def && def.lista ? `<div class="ivRot">Principais casos</div><ul class="ivLista">${def.lista().map(l => `<li>${l}</li>`).join("") || "<li>Nenhum na data.</li>"}</ul>` : ""}
      ${def && def.tela ? `<button class="btn btn-primary btn-xs" type="button" id="ivIr">Abrir a tela ${esc(NOMES[def.tela] || "")} →</button>` : ""}`;
    p.classList.add("aberto"); p.setAttribute("aria-hidden", "false");
    $("#ivFechar").onclick = fechar; $("#ivFechar").focus();
    if (def && def.tela) $("#ivIr").onclick = () => { fechar(); const n = document.querySelector(`[data-section="${def.tela}"]`); if (n) n.click(); };
    if (def && def.serie) {
      const s = def.serie(), cores = [cssv("--serie-real") || "#EA580C", cssv("--serie-plan") || "#64748B", cssv("--serie-meta") || "#B91C1C"];
      const g = new C($("#ivTend"), { type: "line", data: { labels: s.lab.map(l => /^\d{4}-\d{2}-\d{2}$/.test(String(l)) ? dbr(l) : l), datasets: s.ds.map(([label, data], i) => ({ label, data, borderColor: cores[i], backgroundColor: cores[i], borderDash: i ? [6, 4] : [], borderWidth: i ? 1.5 : 2.5, pointRadius: 0, tension: .25 })) },
        options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { position: "top", align: "end", labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true } } },
          scales: { x: { ticks: { maxTicksLimit: 6 } }, y: { ticks: { callback: def.moeda ? v => br(v / 1e6, 0) + " mi" : s.eixo || (v => v) } } } } });
      g.$moeda = !!def.moeda;
    }
  }

  function estilos() {
    const s = document.createElement("style");
    s.textContent = `.chart-wrap canvas{max-height:none!important}
      #ivFaixa{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin-bottom:8px}
      #ivFaixa .ivf-v{display:flex;flex-wrap:wrap;gap:4px 20px;align-items:center;min-width:0}#ivFaixa .ivf-v span{display:flex;flex-direction:column;white-space:nowrap}
      #ivFaixa small{font-size:11px;line-height:14px;color:var(--text-tertiary)}#ivFaixa b{font-size:14px;line-height:18px;font-weight:600;font-variant-numeric:tabular-nums}
      #ivFaixa b.ok{color:var(--ok)}#ivFaixa b.ruim{color:var(--crit)}#ivFaixa .ivf-d{font-size:13px;color:var(--text-tertiary)}#ivFaixa .seg{flex:none}
      .charts-row .card:has(#ivFaixa) ~ .card .chart-wrap{height:332px!important}
      .kpi-card{cursor:pointer;transition:transform .15s,box-shadow .15s,border-color .15s}
      .kpi-card:hover{transform:translateY(-2px)!important;border-color:var(--brand,#EA580C)!important;box-shadow:0 6px 18px rgba(0,0,0,.08)!important}
      .kpi-card:focus-visible{outline:2px solid var(--brand,#EA580C);outline-offset:2px}
      #ivPainel{position:fixed;inset:0;z-index:200;pointer-events:none}
      #ivPainel .kpi-delta{margin:0!important}
      #ivPainel .ivFundo{position:absolute;inset:0;background:rgba(15,23,42,.35);opacity:0;transition:opacity .2s}
      #ivPainel .ivCaixa{position:absolute;top:0;right:0;bottom:0;width:min(440px,100%);background:var(--surface,#fff);color:var(--text);border-left:1px solid var(--border);box-shadow:-12px 0 32px rgba(0,0,0,.15);padding:20px;overflow:auto;transform:translateX(100%);transition:transform .22s ease;display:flex;flex-direction:column;gap:10px}
      #ivPainel.aberto{pointer-events:auto}#ivPainel.aberto .ivFundo{opacity:1}#ivPainel.aberto .ivCaixa{transform:none}
      #ivPainel .ivTopo{display:flex;justify-content:space-between;align-items:center}#ivPainel h3{margin:0;font-size:16px}
      #ivPainel .ivValor{font-size:32px;font-weight:700;line-height:1.1}
      #ivPainel .ivTexto{margin:0;color:var(--text-secondary);font-size:13px;line-height:1.5}
      #ivPainel .ivFormula{background:var(--surface-2);border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.5}
      #ivPainel .ivRot{font-size:13px;font-weight:600;margin-top:4px}#ivPainel .ivRot small{font-weight:400;color:var(--text-tertiary)}
      #ivPainel .ivGraf{height:220px}#ivPainel .ivLista{margin:0;padding-left:18px;font-size:13px;line-height:1.6}
      #ivPainel #ivIr{align-self:flex-start;margin-top:6px}`;
    document.head.appendChild(s);
  }
  function iniciar() {
    estilos();
    document.addEventListener("click", e => { const c = e.target.closest(".kpi-card"); if (!c || e.target.closest(".dica, a, button")) return; abrir(c); });
    document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("kpi-card")) { e.preventDefault(); abrir(e.target); } });
    // cards acessíveis pelo teclado
    new MutationObserver(() => document.querySelectorAll(".kpi-card:not([tabindex])").forEach(c => { c.tabIndex = 0; c.setAttribute("role", "button"); c.title = "Clique para ver a explicação e a evolução"; })).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
  root.INTERATIVO = { abrir, fechar };
})(window);

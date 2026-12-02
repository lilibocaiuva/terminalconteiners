/* Cronograma (Gantt) interativo com caminho crítico (onda 4, 01/12/2026). Só entra com RECURSOS.gantt = true em config.js.
 * Nova tela "Cronograma" no menu. Cada barra é uma tarefa: cinza clara = quando estava planejada (linha de base, tabela 03/04);
 * colorida = quando vai acontecer pela previsão do painel (PCP.previsao: real até a data de status, ritmo real e rede para o resto).
 * Vermelho = crítica (folga 0: se atrasar, a entrega atrasa). Linhas verticais: hoje e prazo do contrato. Dica ao passar o mouse.
 * Não altera app.js nem calc.js: lê os cálculos que o app entrega ao Copiloto (COPILOTO.atualizar).
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.gantt) || !root.Chart) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const mesAno = s => (s ? ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][+s.slice(5, 7) - 1] + "/" + s.slice(2, 4) : "");
  const cssv = (n, p) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || p;
  const COR = { get concluida() { return cssv("--ok", "#16a34a"); }, get critica() { return cssv("--crit", "#dc2626"); }, get andamento() { return cssv("--serie-real", "#2563eb"); }, get folga() { return cssv("--serie-plan", "#f59e0b"); } };
  let ctx = null, filtro = "todas", graf = null;
  if (root.COPILOTO && root.COPILOTO.atualizar) { const o = root.COPILOTO.atualizar; root.COPILOTO.atualizar = n => { ctx = n; const r = o(n); if ($("#section-cronograma.active")) desenhar(); return r; }; }

  function situ(b) { return b.estado === "concluída" ? "concluida" : b.folga <= 0 ? "critica" : b.estado === "em andamento" ? "andamento" : "folga"; }
  const NOME_SIT = { concluida: "concluída", critica: "crítica — se atrasar, a entrega atrasa", andamento: "em andamento, com folga", folga: "ainda não começou, tem folga" };

  function desenhar() {
    if (!ctx || !ctx.M) return; const box = $("#ganttBox"); if (!box) return;
    const { M, R, D } = ctx, PV = R.PV, duHoje = M.duDeData(D), av = {}; (R.E.lista || []).forEach(a => { av[a.id] = a.av; });
    let acts = M.acts.slice().sort((a, b) => a.es - b.es || a.id.localeCompare(b.id));
    if (filtro === "criticas") acts = acts.filter(a => situ(PV.by[a.id]) === "critica");
    if (filtro === "faltam") acts = acts.filter(a => PV.by[a.id].estado !== "concluída");
    const cont = { concluida: 0, critica: 0, andamento: 0, folga: 0 }; M.acts.forEach(a => cont[situ(PV.by[a.id])]++);
    const xMax = Math.max(PV.fim, PV.duContrato, M.fim) + 8;
    box.innerHTML = `<div class="gt-resumo">
        <span class="gt-chip" style="--c:${COR.critica}">${cont.critica} críticas</span><span class="gt-chip" style="--c:${COR.andamento}">${cont.andamento} em andamento com folga</span>
        <span class="gt-chip" style="--c:${COR.folga}">${cont.folga} a começar, com folga</span><span class="gt-chip" style="--c:${COR.concluida}">${cont.concluida} concluídas</span>
        <span class="gt-sep"></span><div class="gt-filtros" role="group" aria-label="Filtrar tarefas">${[["todas", "Todas"], ["faltam", "Só as que faltam"], ["criticas", "Só as críticas"]].map(([k, n]) => `<button class="btn btn-ghost btn-xs${filtro === k ? " sel" : ""}" data-f="${k}">${n}</button>`).join("")}</div></div>
      <p class="gt-como">Cada linha é uma tarefa. <span class="gt-base">barra clara</span> = quando estava planejada · <b>barra colorida</b> = quando vai acontecer · <b style="color:${COR.critica}">vermelho</b> = se atrasar, a entrega da obra atrasa. Passe o mouse para ver datas e folga.</p>
      <div class="gt-graf" style="height:${Math.max(220, acts.length * 24 + 70)}px"><canvas id="ganttCv"></canvas></div>`;
    box.querySelectorAll("[data-f]").forEach(b => (b.onclick = () => { filtro = b.dataset.f; desenhar(); }));
    if (graf) graf.destroy();
    const linhas = { id: "gtLinhas", afterDatasetsDraw(ch) {
      const x = ch.scales.x, ca = ch.chartArea, g = ch.ctx;
      [[duHoje + 0.5, "hoje", "#64748b"], [PV.duContrato + 1, "prazo do contrato", COR.critica]].forEach(([du, txt, cor]) => { const px = x.getPixelForValue(du); if (px < ca.left || px > ca.right) return;
        g.save(); g.strokeStyle = cor; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, ca.top); g.lineTo(px, ca.bottom); g.stroke();
        g.setLineDash([]); g.fillStyle = cor; g.font = "600 11px Inter, system-ui, sans-serif"; g.textAlign = "right"; g.fillText(txt, px - 5, ca.bottom - 8); g.restore(); }); } };
    graf = new root.Chart($("#ganttCv"), {
      type: "bar", plugins: [linhas],
      data: { labels: acts.map(a => `${a.id} · ${a.nome.length > 34 ? a.nome.slice(0, 33) + "…" : a.nome}`), datasets: [
        { label: "Planejado (linha de base)", data: acts.map(a => [a.es, a.ef + 1]), backgroundColor: "rgba(148,163,184,.35)", borderRadius: 4, barPercentage: 0.95, categoryPercentage: 1, grouped: false, order: 2 },
        { label: "Previsto / real", data: acts.map(a => [PV.by[a.id].es, PV.by[a.id].ef + 1]), backgroundColor: acts.map(a => COR[situ(PV.by[a.id])]), borderRadius: 4, barPercentage: 0.5, categoryPercentage: 1, grouped: false, order: 1 }] },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, animation: false, layout: { padding: { top: 14 } },
        interaction: { mode: "index", axis: "y", intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: {
          title: it => { const a = acts[it[0].dataIndex]; return `${a.id} · ${a.nome}`; },
          label: c => { const a = acts[c.dataIndex], b = PV.by[a.id]; return c.datasetIndex === 0 ? `Planejado: ${dbr(M.dataDeDu(a.es))} → ${dbr(M.dataDeDu(a.ef))}` : `Previsto: ${dbr(b.dataInicio)} → ${dbr(b.dataFim)}`; },
          footer: it => { const a = acts[it[0].dataIndex], b = PV.by[a.id], s = situ(b), atraso = b.ef - a.ef;
            return [`Situação: ${NOME_SIT[s]}`, s !== "concluida" ? `Folga: ${b.folga} dias úteis` : "", `Pronta: ${Math.round(100 * (av[a.id] || 0))}%`, atraso > 0 ? `Termina ${atraso} dias úteis depois do planejado` : atraso < 0 ? `Termina ${-atraso} dias úteis antes do planejado` : "No dia planejado"].filter(Boolean); } } } },
        scales: { x: { type: "linear", min: 1, max: xMax, position: "top", ticks: { stepSize: 21, callback: v => mesAno(M.dataDeDu(Math.round(v))) }, grid: { color: "rgba(148,163,184,.18)" } },
          y: { ticks: { autoSkip: false, font: { size: 11 } }, grid: { display: false } } } }
    });
  }

  function criar() {
    if ($("#section-cronograma")) return;
    const ref = $('.nav-item[data-section="planejamento"]'); if (!ref) return;
    const li = document.createElement("li"); li.innerHTML = '<a href="#" class="nav-item" data-section="cronograma" title="Cronograma (Gantt)"><span class="nav-icon"><i data-lucide="gantt-chart"></i></span><span class="nav-text">Cronograma</span></a>';
    ref.parentNode.insertAdjacentElement("afterend", li);
    li.querySelector("a").addEventListener("click", e => { e.preventDefault(); if (root.APP && root.APP.irPara) root.APP.irPara("cronograma"); setTimeout(desenhar, 30); });
    const sec = document.createElement("section"); sec.className = "page-section"; sec.id = "section-cronograma";
    sec.innerHTML = '<div class="section-header"><div><h1 class="section-title">Cronograma</h1><p class="section-sub">O plano × o que está acontecendo, tarefa por tarefa, com o caminho crítico em vermelho.</p></div></div><div class="card glass gt-card"><div id="ganttBox"></div></div>';
    const cen = $("#section-cenarios"); (cen ? cen.parentNode : document.querySelector("main") || document.body).insertBefore(sec, cen || null);
    const s = document.createElement("style");
    s.textContent = `.gt-card{padding:14px 16px}.gt-resumo{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
      .gt-chip{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;padding:4px 10px;border-radius:999px;background:var(--surface-2)}
      .gt-chip::before{content:"";width:10px;height:10px;border-radius:3px;background:var(--c)}.gt-sep{flex:1}
      .gt-filtros{display:inline-flex;gap:4px}.gt-filtros .sel{background:var(--brand-soft,rgba(234,88,12,.12));color:var(--brand,#EA580C)}
      .gt-como{margin:10px 0 6px;font-size:13px;color:var(--text-secondary)}.gt-base{background:rgba(148,163,184,.35);padding:0 6px;border-radius:4px}
      .gt-graf{position:relative}`;
    document.head.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", criar); else criar();
  root.GANTT = { desenhar };
})(window);

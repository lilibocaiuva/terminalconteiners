/* Relatório da semana em PDF (onda 4, 01/12/2026). Só entra com RECURSOS.relatorioSemanal = true em config.js.
 * Um boletim de uma página para quem não é da área: o que mudou na semana (data de status × 7 dias antes), em cartões com seta,
 * os gráficos (Curva S e PPC) como imagem, as tarefas críticas e as restrições atrasadas. Abre já pedindo para salvar em PDF.
 * "Automático": a cada semana nova (calendário real) aparece um aviso no topo do Visão geral: "o relatório da semana está pronto".
 * Botão fixo "Relatório da semana" ao lado de "Gerar relatório". Todos os números saem do calc.js; nada é gravado no banco.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.relatorioSemanal) || !root.Chart) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const br = (n, c = 2) => (isFinite(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }) : "–");
  const pct = (v, c = 0) => (isFinite(v) ? br(100 * v, c) + "%" : "–");
  const mi = v => (isFinite(v) ? "R$ " + br(v / 1e6, 2) + " mi" : "–");
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const LS = "lume_relsem_visto";
  let ctx = null;
  if (root.COPILOTO && root.COPILOTO.atualizar) { const o = root.COPILOTO.atualizar; root.COPILOTO.atualizar = n => { ctx = n; const r = o(n); botao(); aviso(); return r; }; }

  // semana do calendário real (segunda-feira) — o aviso aparece uma vez por semana
  const segunda = () => { const d = new Date(); const dia = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dia); return d.toISOString().slice(0, 10); };
  const chaveSemana = () => segunda() + "|" + (ctx ? ctx.D : "");
  const visto = () => { try { return localStorage.getItem(LS) === chaveSemana(); } catch (e) { return false; } };
  const marcar = () => { try { localStorage.setItem(LS, chaveSemana()); } catch (e) { /* sem storage */ } };

  function imagem(cfg, w = 900, h = 300) { // desenha um gráfico fora da tela e devolve a imagem
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.style.cssText = "position:fixed;left:-9999px;top:0;width:" + w + "px;height:" + h + "px";
    document.body.appendChild(cv);
    cfg.options = Object.assign({ responsive: false, animation: false, devicePixelRatio: 2, plugins: { legend: { position: "top", labels: { boxWidth: 10, color: "#374151", font: { size: 12 } } } } }, cfg.options || {});
    const g = new root.Chart(cv, cfg), url = cv.toDataURL("image/png"); g.destroy(); cv.remove(); return url;
  }

  function dados() {
    const { M, P, D, R } = ctx, D7 = P.addDias(D, -7), E = R.E, E7 = P.evm(M, D7), PV = R.PV, PV7 = P.previsao(M, D7), Q = R.PPC;
    const ultima = Q.semanas[Q.semanas.length - 1], RE = R.RE.filter(r => r.vencida), crit = PV.critica.map(id => E.lista.find(a => a.id === id)).filter(Boolean);
    const s = P.curvaS(M, D), risco = root.RISCO ? root.RISCO.simular(M, P, D, { base: PV }) : null;
    return { M, P, D, D7, E, E7, PV, PV7, Q, ultima, RE, crit, s, risco, hh: R.EF, CO: R.CO };
  }

  function pagina(d) {
    const seta = (agora, antes, melhorSeSobe, fmt) => { const dif = agora - antes; if (!isFinite(dif) || Math.abs(dif) < 1e-9) return `<span class="igual">= igual à semana passada</span>`;
      const bom = melhorSeSobe ? dif > 0 : dif < 0; return `<span class="${bom ? "bom" : "ruim"}">${dif > 0 ? "▲" : "▼"} ${fmt(Math.abs(dif))} na semana</span>`; };
    const atrasoAgora = d.PV.atrasoContrato, atrasoAntes = d.PV7.atrasoContrato;
    const cs = imagem({ type: "line", data: { labels: d.s.lab.map(dbr), datasets: [["Planejado", d.s.vp, "#64748B", [6, 4]], ["Feito (valor agregado)", d.s.va, "#EA580C", []], ["Gasto (custo real)", d.s.cr, "#2563EB", []]].map(([label, data, c, dash]) => ({ label, data, borderColor: c, backgroundColor: c, borderDash: dash, pointRadius: 0, borderWidth: 2.5, tension: .25 })) },
      options: { scales: { y: { ticks: { callback: v => (v / 1e6).toFixed(0) + " mi" } }, x: { ticks: { maxTicksLimit: 9 } } } } });
    const pp = imagem({ data: { labels: d.Q.semanas.map(w => w.semana.slice(5)), datasets: [
      { type: "bar", label: "Tarefas cumpridas na semana (%)", data: d.Q.semanas.map(w => 100 * w.ppc), backgroundColor: d.Q.semanas.map(w => w.ppc >= d.Q.meta ? "rgba(22,163,74,.8)" : "rgba(148,163,184,.7)") },
      { type: "line", label: "Meta", data: d.Q.semanas.map(() => 100 * d.Q.meta), borderColor: "#B91C1C", borderDash: [6, 4], pointRadius: 0 }] }, options: { scales: { y: { min: 0, max: 100 } } } }, 900, 240);
    const card = (ic, tit, valor, mud, nota) => `<div class="card"><div class="ic">${ic}</div><small>${tit}</small><b>${valor}</b>${mud}${nota ? `<i>${nota}</i>` : ""}</div>`;
    const chance = d.risco ? Math.round(100 * d.risco.chance) : null;
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório da semana · ${dbr(d.D)}</title><style>
      @page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font:12px/1.45 Arial,Helvetica,sans-serif;color:#111827;margin:0;background:#f3f4f6}
      .pag{background:#fff;width:190mm;margin:8mm auto;padding:9mm 10mm;box-shadow:0 2px 10px #0002}
      header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #EA580C;padding-bottom:6px;margin-bottom:10px}
      h1{font-size:20px;margin:0}header small{color:#6b7280}.marca{font-weight:700;color:#EA580C}
      .frase{font-size:14px;background:#fff7ed;border-left:5px solid #EA580C;padding:8px 12px;border-radius:6px;margin:0 0 10px}
      .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
      .card{border:1px solid #e5e7eb;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:1px}.card .ic{font-size:18px}.card small{color:#6b7280}.card b{font-size:18px}.card i{color:#6b7280;font-style:normal;font-size:11px}
      .bom{color:#16a34a;font-weight:700}.ruim{color:#dc2626;font-weight:700}.igual{color:#6b7280}
      h2{font-size:14px;margin:10px 0 4px;color:#1f2937}img{width:100%;border:1px solid #f1f5f9;border-radius:6px}
      ul{margin:4px 0;padding-left:18px}li{margin:2px 0}.fonte{font-size:10px;color:#6b7280;margin-top:8px}
      .duas{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      .barra{position:sticky;top:0;background:#111827;color:#fff;padding:8px 14px;display:flex;gap:12px;align-items:center}.barra button{padding:6px 12px;border-radius:6px;border:0;cursor:pointer;background:#EA580C;color:#fff;font-weight:700}
      @media print{body{background:#fff}.pag{box-shadow:none;margin:0;width:auto}.barra{display:none}}</style></head><body>
      <div class="barra"><b>Relatório da semana</b><span>Para salvar em PDF, escolha "Salvar como PDF" na janela de impressão.</span><button onclick="print()">Salvar PDF</button></div>
      <div class="pag"><header><div><div class="marca">Lume Consultoria</div><h1>Terminal Baía Norte · Relatório da semana</h1></div><small>semana de ${dbr(d.D7)} a ${dbr(d.D)}</small></header>
      <p class="frase">${atrasoAgora > 0 ? `A obra está prevista para <b>${dbr(d.PV.dataFim)}</b>, <b>${atrasoAgora} dias úteis depois do contrato</b>` : `A obra está prevista para <b>${dbr(d.PV.dataFim)}</b>, dentro do contrato`}${atrasoAgora !== atrasoAntes ? ` (${atrasoAgora > atrasoAntes ? "piorou" : "melhorou"} ${Math.abs(atrasoAgora - atrasoAntes)} dias úteis na semana)` : " (igual à semana passada)"}. Está <b>${pct(d.E.avancoReal)} pronta</b>; o plano pedia ${pct(d.E.avancoPlan)}.${chance != null ? ` Seguindo como está, a chance de cumprir o contrato é de <b>${chance}%</b>.` : ""}</p>
      <div class="cards">
        ${card("📅", "Entrega prevista", dbr(d.PV.dataFim), seta(atrasoAgora, atrasoAntes, false, v => v + " du"), `contrato ${dbr(d.PV.dataFim && d.M.dataDeDu(d.PV.duContrato))}`)}
        ${card("🏗️", "Obra pronta", pct(d.E.avancoReal, 1), seta(d.E.avancoReal, d.E7.avancoReal, true, v => br(100 * v, 1) + " pontos"), `plano: ${pct(d.E.avancoPlan, 1)}`)}
        ${card("⏱️", "Ritmo (IDP)", br(d.E.idp), seta(d.E.idp, d.E7.idp, true, v => br(v)), "1,00 = no ritmo do plano")}
        ${card("💰", "Gasto × feito (IDC)", br(d.E.idc), seta(d.E.idc, d.E7.idc, true, v => br(v)), `gasto até agora ${mi(d.E.cr)}`)}
        ${card("✅", "Tarefas cumpridas na semana", d.ultima ? pct(d.ultima.ppc) : "–", "", `meta ${pct(d.Q.meta)} · ${d.ultima ? `${d.ultima.ok} de ${d.ultima.n}` : ""}`)}
        ${card("📦", "Pedidos atrasados", d.CO.atrasados.length, "", `de ${d.CO.abertos.length} em aberto`)}
      </div>
      <h2>Feito × planejado × gasto (Curva S)</h2><img src="${cs}" alt="Curva S">
      <div class="duas"><div><h2>Tarefas cumpridas por semana (PPC)</h2><img src="${pp}" alt="PPC por semana"></div>
        <div><h2>O que precisa de atenção</h2><ul>
          ${d.crit.slice(0, 4).map(a => `<li>🔴 <b>${esc(a.id)}</b> ${esc(a.nome)}: ${pct(a.av)} pronta (plano ${pct(a.plan)}) — se atrasar, a entrega atrasa.</li>`).join("")}
          ${d.RE.slice(0, 3).map(r => `<li>🧱 Falta <b>${esc(String(r.tipo).toLowerCase())}</b> para ${esc(r.ida)} há ${r.diasAtraso} dias (${esc(r.resp || "")}).</li>`).join("")}
          ${d.CO.atrasados.slice(0, 2).map(p => `<li>📦 Pedido ${esc(p.id)} (${esc(p.mat)}) atrasado ${p.atraso} dias.</li>`).join("")}
        </ul></div></div>
      <p class="fonte">Fonte: sistema Lume (calc.js) sobre as tabelas 03, 04, 12, 15 a 22 · comparação da data de status ${dbr(d.D)} com ${dbr(d.D7)} · gerado em ${new Date().toLocaleString("pt-BR")}.</p></div>
      <script>setTimeout(function(){ try{ print(); }catch(e){} }, 600);<\/script></body></html>`;
  }

  function abrir() {
    if (!ctx || !ctx.M) return;
    const win = root.open("", "_blank"); if (!win) { alert("O navegador bloqueou a janela do relatório. Permita pop-ups para este site."); return; }
    win.document.write("<p style='font:16px Arial;padding:20px'>Montando o relatório da semana…</p>");
    setTimeout(() => { const h = pagina(dados()); win.document.open(); win.document.write(h); win.document.close(); marcar(); const a = $("#relSemAviso"); if (a) a.remove(); }, 30);
  }

  function botao() {
    const cab = document.querySelector("#section-dashboard .section-header"); if (!cab || $("#btnRelSem")) return;
    const b = document.createElement("button"); b.id = "btnRelSem"; b.className = "btn btn-ghost"; b.innerHTML = '<i data-lucide="calendar-check"></i>Relatório da semana (PDF)'; b.onclick = abrir; cab.appendChild(b);
  }
  function aviso() {
    if (visto() || $("#relSemAviso")) return;
    const sec = $("#section-dashboard .section-header"); if (!sec) return;
    const a = document.createElement("div"); a.id = "relSemAviso";
    a.innerHTML = `<span>📄 <b>O relatório da semana está pronto</b> · semana até ${dbr(ctx.D)}, com gráficos, o que mudou e o que precisa de atenção.</span><button class="btn btn-primary btn-xs" type="button">Abrir e salvar PDF</button><button class="btn btn-ghost btn-xs" type="button" aria-label="Dispensar">Agora não</button>`;
    sec.insertAdjacentElement("afterend", a);
    const [abre, fecha] = a.querySelectorAll("button"); abre.onclick = abrir; fecha.onclick = () => { marcar(); a.remove(); };
    if (!$("#relSemCss")) { const s = document.createElement("style"); s.id = "relSemCss";
      s.textContent = "#relSemAviso{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 14px;padding:10px 14px;border-radius:10px;background:rgba(234,88,12,.1);border:1px solid rgba(234,88,12,.35);font-size:13.5px}#relSemAviso span{flex:1}";
      document.head.appendChild(s); }
  }
  root.RELATORIO_SEMANAL = { abrir, pagina: () => pagina(dados()) };
})(window);

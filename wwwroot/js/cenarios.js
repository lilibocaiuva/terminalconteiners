/* Tela "Cenários" (26/11/2026, J29): compara formas de recuperar o prazo, com as premissas do D12 do grupo.
 * Cada cenário diz, para as atividades não concluídas: hora extra (0 a 2 h/dia), segunda frente (sim/não) e dependências removidas.
 * Os números saem de PCP.cenario() (calc.js): término pela previsão nivelada a 185 pessoas, custo adicional e benefícios contra o S0.
 * Arquivo próprio; o app.js só chama CENARIOS.desenhar() no fim de desenharTudo(). Os cenários editados ficam no navegador.
 */
(function (root) {
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rs = v => (isFinite(v) ? (v < 0 ? "− " : "") + "R$ " + Math.abs(Math.round(v)).toLocaleString("pt-BR") : "–");
  const mil = v => (isFinite(v) ? (v < 0 ? "− " : "") + "R$ " + Math.round(Math.abs(v) / 1e3).toLocaleString("pt-BR") + " mil" : "–");
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const LS = "pcp_tbn_cenarios_v1";
  const cinco = ["A10", "A12", "A14", "A15", "A16"], todos = (ids, o) => Object.fromEntries(ids.map(i => [i, Object.assign({}, o)]));
  const PADRAO = () => [
    { id: "S0", nome: "S0 · Seguir como está", desc: "Nenhuma ação: a obra segue no ritmo atual (previsão nivelada a 185 pessoas).", acoes: {}, semDependencia: [] },
    { id: "S1", nome: "S1 · Hora extra", desc: "2 h extras por dia em A10, A12, A14, A15 e A16.", acoes: todos(cinco, { he: 2 }), semDependencia: [] },
    { id: "S2", nome: "S2 · Segunda frente", desc: "Segunda equipe em A10, A12, A14, A15 e A16.", acoes: todos(cinco, { frente: true }), semDependencia: [] },
    { id: "S3", nome: "S3 · Misto", desc: "Hora extra em A10 e A14; segunda frente em A12, A15 e A16.", acoes: Object.assign(todos(["A10", "A14"], { he: 2 }), todos(["A12", "A15", "A16"], { frente: true })), semDependencia: [] },
    { id: "LV", nome: "Replanejamento (Lívia)", desc: "A pintura (A16) deixa de esperar os acabamentos (A15); hora extra só em A10, A12 e A16.", acoes: todos(["A10", "A12", "A16"], { he: 2 }), semDependencia: ["A16<A15"] }
  ];
  const D12 = { S0: ["2027-05-13", 0], S1: ["2027-04-19", 71000], S2: ["2027-03-19", 277000], S3: ["2027-03-31", 201000], LV: ["2027-04-19", 51000] };
  let cenarios = (() => { try { const c = JSON.parse(localStorage.getItem(LS)); return Array.isArray(c) && c.length ? c : PADRAO(); } catch (e) { return PADRAO(); } })();
  let ativo = cenarios[1] ? cenarios[1].id : "S0", ctx = null, grafico = null;
  const salvar = () => { try { localStorage.setItem(LS, JSON.stringify(cenarios)); } catch (e) { /* sem storage: vale só nesta aba */ } };

  function estilos() {
    if ($("#cenCss")) return; const s = document.createElement("style"); s.id = "cenCss";
    s.textContent = `.cen-abas{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}.cen-abas button.sel{outline:2px solid #3b82f6}
      .cen-melhor{border-left:6px solid #16a34a;padding:10px 14px;border-radius:10px;background:rgba(22,163,74,.1);margin-bottom:12px;font-size:1.02rem}
      .cen-tab td,.cen-tab th{white-space:nowrap}.cen-tab .pos{color:#16a34a;font-weight:700}.cen-tab .neg{color:#dc2626;font-weight:700}
      .cen-ed td{vertical-align:top}.cen-ed select{min-width:70px}.cen-dep label{display:inline-flex;gap:4px;margin-right:8px;font-size:.85rem}`;
    document.head.appendChild(s);
  }

  function calcular() {
    const { M, P, D, R } = ctx, base = R && R.PV ? R.PV : P.previsao(M, D), s0 = P.previsaoNivelada(M, D, { base });
    return cenarios.map(c => ({ c, r: P.cenario(M, D, c, { base, s0 }) }));
  }

  function desenhar(novo) {
    ctx = novo || ctx; const box = $("#cenBox"); if (!box || !ctx || !ctx.M) return; estilos();
    const res = calcular(), melhor = res.filter(x => x.c.id !== "S0").sort((a, b) => b.r.saldo - a.r.saldo)[0], s0 = res.find(x => x.c.id === "S0") || res[0];
    const fonte = `Fonte: término = previsão nivelada a ${s0.r.premissas.limite} pessoas (tabelas 03, 04, 07 e 16; data ${dbr(ctx.D)}); custo = tabelas 05, 06 e 07 com as premissas do D12; multa, ganho operacional e administração local = tabela 01.`;
    box.innerHTML =
      (melhor ? `<div class="cen-melhor"><i data-lucide="lightbulb"></i> <b>Melhor saldo: ${esc(melhor.c.nome)}</b> — entrega em <b>${dbr(melhor.r.dataFim)}</b> (${melhor.r.recuperados} dias úteis antes do que seguir como está), custa <b>${mil(melhor.r.custoAdicional)}</b> e devolve <b>${mil(melhor.r.saldo)}</b> líquidos à empresa (multa evitada + operação começando antes + administração local economizada − custo).</div>` : "") +
      `<div class="card glass"><div class="card-header"><h3>Comparação dos cenários</h3></div><div style="overflow-x:auto"><table class="data-table cen-tab"><thead><tr><th>Cenário</th><th>Entrega</th><th>Atraso sobre o contrato</th><th>Multa</th><th>Ganho operacional + adm. local recuperados</th><th>Custo adicional</th><th>Saldo</th><th>D12 do grupo</th></tr></thead><tbody>` +
      res.map(({ c, r }) => { const ref = D12[c.id];
        return `<tr><td><b>${esc(c.nome)}</b></td><td>${dbr(r.dataFim)}</td><td>${r.atrasoContrato > 0 ? `<span class="neg">+${r.atrasoContrato} du</span>` : `<span class="pos">${r.atrasoContrato < 0 ? `${-r.atrasoContrato} du antes do prazo` : "no prazo"}</span>`}</td><td>${rs(r.multa)}</td><td>${rs(r.ganhoOperacional + r.admLocal)}</td><td>${rs(r.custoAdicional)}</td><td class="${r.saldo >= 0 ? "pos" : "neg"}">${rs(r.saldo)}</td><td><small>${ref ? `${dbr(ref[0])} · ${mil(ref[1])}` : "—"}</small></td></tr>`; }).join("") +
      `</tbody></table></div><p class="section-sub" style="margin-top:8px">${esc(fonte)}</p></div>` +
      `<div class="card glass" style="margin-top:16px"><div class="card-header"><h3>Custo × o que volta para a empresa</h3></div><div class="chart-wrap" style="height:260px"><canvas id="cenGraf"></canvas></div></div>` +
      `<div class="card glass" style="margin-top:16px"><div class="card-header"><h3>Montar ou ajustar um cenário</h3></div><div class="cen-abas">${cenarios.map(c => `<button class="btn btn-ghost btn-xs${c.id === ativo ? " sel" : ""}" data-cen="${esc(c.id)}">${esc(c.nome)}</button>`).join("")}<button class="btn btn-primary btn-xs" id="cenNovo">+ Novo cenário</button><button class="btn btn-ghost btn-xs" id="cenPadrao">Restaurar S0–S3 e Lívia</button></div>` + editor(res) + `</div>`;
    box.querySelectorAll("[data-cen]").forEach(b => (b.onclick = () => { ativo = b.dataset.cen; desenhar(); }));
    $("#cenNovo").onclick = () => { const id = "C" + Date.now().toString(36); cenarios.push({ id, nome: "Novo cenário " + (cenarios.length - 4), desc: "Monte as ações abaixo.", acoes: {}, semDependencia: [] }); ativo = id; salvar(); desenhar(); };
    $("#cenPadrao").onclick = () => { if (!confirm("Voltar os cinco cenários ao padrão do D12 e apagar os cenários novos?")) return; cenarios = PADRAO(); ativo = "S1"; salvar(); desenhar(); };
    ligarEditor();
    if (root.Chart) { if (grafico) grafico.destroy(); const el = $("#cenGraf");
      grafico = new Chart(el, { type: "bar", data: { labels: res.map(x => x.c.nome.split(" · ")[0]), datasets: [
        { label: "Custo adicional", data: res.map(x => Math.round(x.r.custoAdicional)), backgroundColor: "rgba(220,38,38,.75)" },
        { label: "Multa evitada + ganho + adm. local", data: res.map(x => Math.round(x.r.multaEvitada + x.r.ganhoOperacional + x.r.admLocal)), backgroundColor: "rgba(22,163,74,.75)" },
        { label: "Saldo", data: res.map(x => Math.round(x.r.saldo)), backgroundColor: "rgba(59,130,246,.85)" }] },
        options: { responsive: true, maintainAspectRatio: false, animation: false, scales: { y: { ticks: { callback: v => "R$ " + (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mi" } } } } }); }
  }

  function editor(res) {
    const c = cenarios.find(x => x.id === ativo) || cenarios[0], r = (res.find(x => x.c.id === c.id) || {}).r, { M, D, R } = ctx, base = R && R.PV ? R.PV : ctx.P.previsao(M, D);
    const lista = M.acts.filter(a => base.by[a.id].estado !== "concluída").sort((a, b) => base.by[a.id].folga - base.by[b.id].folga || base.by[a.id].es - base.by[b.id].es);
    return `<p><input class="select-input" id="cenNome" value="${esc(c.nome)}" style="width:320px"> <small>${esc(c.desc || "")}</small>${r ? ` · <b>entrega ${dbr(r.dataFim)}</b>, custo ${mil(r.custoAdicional)}, saldo ${mil(r.saldo)}` : ""}${!["S0", "S1", "S2", "S3", "LV"].includes(c.id) ? ` <button class="btn btn-danger btn-xs" id="cenApagar">apagar</button>` : ""}</p>
      <div style="overflow-x:auto;max-height:420px"><table class="data-table cen-ed"><thead><tr><th>Atividade</th><th>Folga</th><th>Hora extra (h/dia)</th><th>2ª frente</th><th>Não esperar por…</th><th>Efeito</th></tr></thead><tbody>` +
      lista.map(a => { const b = base.by[a.id], ac = c.acoes[a.id] || {}, d = r && r.detalhe[a.id];
        const deps = M.preds[a.id].map(p => { const k = a.id + "<" + p.p; return `<label><input type="checkbox" data-dep="${esc(k)}"${c.semDependencia.includes(k) ? " checked" : ""}>${esc(p.p)}</label>`; }).join("") || "—";
        return `<tr><td>${b.folga <= 0 ? "<span class='chip red'>crítica</span> " : ""}<b>${esc(a.id)}</b> ${esc(a.nome)}<br><small>${esc(b.estado)}</small></td><td>${b.folga} du</td>
          <td><select class="select-input" data-he="${esc(a.id)}">${[0, 1, 2].map(h => `<option${+ac.he === h ? " selected" : ""}>${h}</option>`).join("")}</select></td>
          <td><input type="checkbox" data-fr="${esc(a.id)}"${ac.frente ? " checked" : ""}></td><td class="cen-dep">${deps}</td>
          <td><small>${d ? `${d.duracaoAntes} → ${d.duracaoDepois} du · ${mil(d.custo)}` : ""}</small></td></tr>`; }).join("") + `</tbody></table></div>`;
  }

  function ligarEditor() {
    const c = cenarios.find(x => x.id === ativo); if (!c) return;
    const muda = () => { salvar(); desenhar(); };
    $("#cenNome").onchange = e => { c.nome = e.target.value || c.nome; muda(); };
    if ($("#cenApagar")) $("#cenApagar").onclick = () => { cenarios = cenarios.filter(x => x.id !== c.id); ativo = "S0"; muda(); };
    document.querySelectorAll("[data-he]").forEach(el => (el.onchange = () => { const id = el.dataset.he; c.acoes[id] = Object.assign({}, c.acoes[id], { he: +el.value }); muda(); }));
    document.querySelectorAll("[data-fr]").forEach(el => (el.onchange = () => { const id = el.dataset.fr; c.acoes[id] = Object.assign({}, c.acoes[id], { frente: el.checked }); muda(); }));
    document.querySelectorAll("[data-dep]").forEach(el => (el.onchange = () => { const k = el.dataset.dep; c.semDependencia = el.checked ? [...new Set(c.semDependencia.concat(k))] : c.semDependencia.filter(x => x !== k); muda(); }));
  }

  root.CENARIOS = { desenhar, PADRAO, D12 };
})(window);

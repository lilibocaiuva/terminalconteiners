/* Simulações de prazo — leitura executiva (onda 4, 01/12/2026; visual refeito no padrão do projeto Cerâmica/Lume).
 * Só entra com RECURSOS.cenariosSimples = true em config.js.
 * Estrutura igual à tela de Cenários do projeto Cerâmica: frase-resposta no topo, faixa de indicadores (KPI), seção "Comparação"
 * com tabela densa, seção com o término de cada cenário contra o prazo do contrato e a tela técnica antiga em "Ver detalhes".
 * Tokens de cor e tipografia copiados do design system da Cerâmica (IBM Plex; laranja só para marca; vermelho só para crítico).
 * Os números são os mesmos: PCP.cenario() do calc.js. Abre as vagas #cenVagaRisco e #cenVagaSugestoes para os outros recursos.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.cenariosSimples) || !root.CENARIOS) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const rs = v => (isFinite(v) ? (v < 0 ? "− " : "") + "R$ " + Math.abs(Math.round(v)).toLocaleString("pt-BR") : "–");
  const mi = v => { if (!isFinite(v)) return "–"; const a = Math.abs(v), s = v < 0 ? "− " : ""; return a >= 1e6 ? `${s}R$ ${(a / 1e6).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi` : `${s}R$ ${Math.round(a / 1e3).toLocaleString("pt-BR")} mil`; };
  const LS = "pcp_tbn_cenarios_v1";
  const ACAO = {
    S0: "Nenhuma ação: a obra segue no ritmo atual.",
    S1: "2 h extras por dia nas 5 tarefas críticas.",
    S2: "Segunda equipe nas 5 tarefas críticas.",
    S3: "Hora extra em 2 tarefas e segunda equipe em 3.",
    LV: "Pintura sem esperar os acabamentos, com hora extra em 3 tarefas."
  };
  const acao = c => ACAO[c.id] || c.desc || "Cenário montado pela equipe.";
  let ctx = null, timer = null, graf = null;
  // premissa do canteiro: sem limite de pessoas (a do D12 e do relatório ao comitê) ou até 185 pessoas; a tela sempre diz qual está em uso
  let livre = true; try { livre = localStorage.getItem("lume_canteiro") !== "185"; } catch (e) { /* vale a do D12 */ }
  const LIM = () => (livre ? 9999 : 185);

  const lista = () => { try { const c = JSON.parse(localStorage.getItem(LS)); if (Array.isArray(c) && c.length) return c; } catch (e) { /* padrão */ } return root.CENARIOS.PADRAO(); };
  function calcular() {
    const { M, P, D, R } = ctx, base = R && R.PV ? R.PV : P.previsao(M, D), s0 = P.previsaoNivelada(M, D, { base, limite: LIM() });
    return lista().map(c => ({ c, r: P.cenario(M, D, c, { base, s0, limite: LIM() }) }));
  }
  const selo = r => r.atrasoContrato > 0 ? `<span class="lc-selo critico">+${r.atrasoContrato} du</span>` : r.atrasoContrato < 0 ? `<span class="lc-selo ok">${-r.atrasoContrato} du antes</span>` : `<span class="lc-selo ok">no prazo</span>`;
  const kpi = (rot, val, det, st) => `<div class="lc-kpi"><div class="lc-kpi-rot">${rot}</div><div class="lc-kpi-val${st ? " " + st : ""}">${val}</div><div class="lc-kpi-det">${det || ""}</div></div>`;

  function montar() {
    if (!ctx || !ctx.M) return; const alvo = $("#cenSimples"); if (!alvo) return;
    const res = calcular(), s0 = (res.find(x => x.c.id === "S0") || res[0]);
    const melhor = res.filter(x => x.c.id !== "S0").sort((a, b) => b.r.saldo - a.r.saldo)[0] || s0;
    const contrato = ctx.P.ymd(ctx.M.P.data_contratual_entrega), m = melhor.r, z = s0.r;
    const retorno = m.custoAdicional > 0 ? (m.multaEvitada + m.ganhoOperacional + m.admLocal) / m.custoAdicional : NaN;
    alvo.innerHTML = `
      <p class="lc-resposta${z.atrasoContrato > 0 ? " critico" : ""}">Seguindo como está, a obra termina em <strong>${dbr(z.dataFim)}</strong>${z.atrasoContrato > 0 ? `, <strong>${z.atrasoContrato} dias úteis além do contrato</strong>, com multa de ${rs(z.multa)}` : ", dentro do contrato"}.
        A melhor opção entre os ${res.length} cenários é <b>${esc(melhor.c.nome)}</b>: entrega em ${dbr(m.dataFim)}, custo de ${mi(m.custoAdicional)} e saldo de ${mi(m.saldo)} para a empresa.${m.nivelada.picoEfetivo > 185 ? ` Exige até ${m.nivelada.picoEfetivo} pessoas no canteiro, acima do limite de 185.` : ""}</p>
      <div class="lc-prem"><span>Canteiro:</span><div class="seg" role="group" aria-label="Premissa do canteiro"><button class="btn btn-xs${livre ? " on" : ""}" type="button" data-lim="livre">Sem limite de pessoas (D12)</button><button class="btn btn-xs${livre ? "" : " on"}" type="button" data-lim="185">Até 185 pessoas</button></div></div>
      <div class="lc-kpis">
        ${kpi("Término seguindo como está", dbr(z.dataFim), z.atrasoContrato > 0 ? `+${z.atrasoContrato} du · multa ${mi(z.multa)}` : "dentro do contrato", z.atrasoContrato > 0 ? "critico" : "ok")}
        ${kpi("Prazo do contrato", dbr(contrato), "data contratual de entrega")}
        ${kpi("Melhor opção", esc(melhor.c.nome.split(" · ")[0]), esc(melhor.c.nome.split(" · ")[1] || ""), "ok")}
        ${kpi("Término da melhor opção", dbr(m.dataFim), m.atrasoContrato < 0 ? `${-m.atrasoContrato} du antes do contrato` : m.atrasoContrato > 0 ? `+${m.atrasoContrato} du` : "no prazo", m.atrasoContrato > 0 ? "critico" : "ok")}
        ${kpi("Custo da melhor opção", mi(m.custoAdicional), "hora extra, equipe e equipamentos")}
        ${kpi("Saldo para a empresa", mi(m.saldo), isFinite(retorno) ? `retorno de ${retorno.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} × o custo` : "", m.saldo >= 0 ? "ok" : "critico")}
      </div>
      <div id="cenVagaRisco"></div>
      <section class="lc-secao"><div class="lc-secao-cab"><h2>Comparação</h2><span class="lc-desc">${livre ? "Término sem limite de pessoas no canteiro (premissa do D12)" : "Término com o canteiro limitado a 185 pessoas"}; custo e benefícios com as premissas do D12, na data ${dbr(ctx.D)}.</span></div>
        <div class="lc-rolagem"><table class="lc-tabela"><thead><tr><th>Cenário</th><th>O que se faz</th><th>Término</th><th>Contra o contrato</th><th class="num">Pico de pessoas</th><th class="num">Multa</th><th class="num">Custo adicional</th><th class="num">Saldo</th></tr></thead><tbody>
        ${res.slice().sort((a, b) => b.r.saldo - a.r.saldo).map(({ c, r }) => `<tr class="${c.id === melhor.c.id ? "sel" : ""}"><td><b>${esc(c.nome)}</b>${c.id === melhor.c.id ? ' <span class="lc-selo ok">recomendado</span>' : ""}</td><td class="quebra">${esc(acao(c))}</td>
          <td class="num">${dbr(r.dataFim)}</td><td>${selo(r)}</td><td class="num">${r.nivelada.picoEfetivo}</td><td class="num">${rs(r.multa)}</td><td class="num">${rs(r.custoAdicional)}</td><td class="num"><strong class="${r.saldo > 0 ? "ok" : r.saldo < 0 ? "critico" : ""}">${rs(r.saldo)}</strong></td></tr>`).join("")}
        </tbody></table></div>
        <p class="lc-nota">Saldo = multa evitada + dias de operação ganhos + administração local economizada − custo adicional, sempre contra "seguir como está".</p></section>
      <section class="lc-secao"><div class="lc-secao-cab"><h2>Término de cada cenário</h2><span class="lc-desc">Da data de status até a entrega; a linha tracejada é o prazo do contrato.</span></div>
        <div class="lc-corpo"><div style="height:${res.length * 34 + 50}px"><canvas id="lcTermino"></canvas></div></div></section>
      <div id="cenVagaSugestoes"></div>`;
    alvo.querySelectorAll("[data-lim]").forEach(b => (b.onclick = () => { livre = b.dataset.lim === "livre"; try { localStorage.setItem("lume_canteiro", livre ? "livre" : "185"); } catch (e) { /* só nesta aba */ } montar(); }));
    desenharTermino(res, melhor, contrato);
    alvo.dispatchEvent(new CustomEvent("cenarios:pronto", { bubbles: true, detail: { ctx, res, melhor } }));
  }

  function desenharTermino(res, melhor, contrato) {
    if (!root.Chart) return; if (graf) graf.destroy();
    const { M, D } = ctx, du = d => M.duDeData(d), hoje = du(D), cc = du(contrato), css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const ord = res.slice().sort((a, b) => a.r.fim - b.r.fim), escuro = document.documentElement.getAttribute("data-theme") === "dark";
    const cOk = escuro ? "#e6e8eb" : "#1f2a37", cCrit = escuro ? "#e5534b" : "#b42318", cMarca = escuro ? "#d4703f" : "#b4532a";
    const linha = { id: "lcContrato", afterDatasetsDraw(ch) { const x = ch.scales.x.getPixelForValue(cc), a = ch.chartArea, g = ch.ctx; g.save(); g.strokeStyle = cCrit; g.setLineDash([4, 4]); g.lineWidth = 1.25; g.beginPath(); g.moveTo(x, a.top); g.lineTo(x, a.bottom); g.stroke(); g.setLineDash([]); g.fillStyle = cCrit; g.font = "500 11px 'IBM Plex Sans', Inter, sans-serif"; g.textAlign = "center"; g.fillText("contrato " + dbr(contrato), x, a.top - 6); g.restore(); } };
    graf = new root.Chart($("#lcTermino"), { type: "bar", plugins: [linha],
      data: { labels: ord.map(x => x.c.nome), datasets: [{ label: "Término", data: ord.map(x => [hoje, x.r.fim]), backgroundColor: ord.map(x => x.c.id === melhor.c.id ? cMarca : x.r.atrasoContrato > 0 ? cCrit : cOk), barThickness: 10, borderRadius: 2 }] },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, animation: false, layout: { padding: { top: 16, right: 8 } },
        interaction: { mode: "index", axis: "y", intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { title: it => ord[it[0].dataIndex].c.nome, label: c => { const r = ord[c.dataIndex].r; return [`Término: ${dbr(r.dataFim)}`, r.atrasoContrato > 0 ? `${r.atrasoContrato} du além do contrato` : r.atrasoContrato < 0 ? `${-r.atrasoContrato} du antes do contrato` : "no prazo", `Custo: ${rs(r.custoAdicional)} · saldo: ${rs(r.saldo)}`]; } } } },
        scales: { x: { type: "linear", min: hoje, max: Math.max(cc, ...ord.map(x => x.r.fim)) + 6,
            afterBuildTicks: ax => { const t = []; for (let v = hoje; v <= ax.max; v += 21) t.push({ value: v }); ax.ticks = t; }, ticks: { stepSize: 21, color: css("--text-tertiary") || "#68707a", callback: v => { const d = M.dataDeDu(Math.round(v)); return d ? d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(2, 4) : ""; } }, grid: { color: escuro ? "#2a323c" : "#e4e4e0" } },
          y: { grid: { display: false }, ticks: { color: escuro ? "#e6e8eb" : "#1f2a37", font: { size: 12 } } } } } });
  }

  function estrutura() {
    if ($("#cenSimples")) return;
    const box = $("#cenBox"); if (!box) return;
    const sec = $("#section-cenarios"); sec.classList.add("lc");
    const simples = document.createElement("div"); simples.id = "cenSimples";
    const det = document.createElement("details"); det.id = "cenDetalhes"; det.className = "lc-secao"; det.innerHTML = '<summary class="lc-secao-cab"><h2>Detalhes técnicos e montagem de cenários (canteiro até 185 pessoas)</h2><span class="lc-ver">Ver detalhes</span></summary>';
    const corpo = document.createElement("div"); corpo.className = "lc-corpo"; det.appendChild(corpo);
    box.parentNode.insertBefore(simples, box); box.parentNode.insertBefore(det, box); corpo.appendChild(box);
    det.addEventListener("toggle", () => { det.querySelector(".lc-ver").textContent = det.open ? "Esconder" : "Ver detalhes"; });
    const sub = sec.querySelector(".section-sub"); if (sub) sub.remove();
    new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(montar, 150); }).observe(box, { childList: true });
    if (!document.getElementById("lcFonte")) { const l = document.createElement("link"); l.id = "lcFonte"; l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"; document.head.appendChild(l); }
    const s = document.createElement("style");
    s.textContent = `
      #section-cenarios.lc{--lc-fundo:#f7f7f5;--lc-sup:#fff;--lc-sup2:#fafaf8;--lc-borda:#e4e4e0;--lc-borda-f:#d2d2cc;--lc-txt:#1f2a37;--lc-txt2:#5b6472;--lc-txt3:#68707a;
        --lc-marca:#b4532a;--lc-marca-s:rgba(180,83,42,.1);--lc-ok:#2f7d4f;--lc-ok-s:rgba(47,125,79,.1);--lc-at:#946112;--lc-at-s:rgba(183,121,31,.1);--lc-crit:#b42318;--lc-crit-s:rgba(180,35,24,.1);--lc-neu-s:rgba(138,145,156,.12);
        font-family:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--lc-txt)}
      html[data-theme="dark"] #section-cenarios.lc{--lc-fundo:#0f1419;--lc-sup:#161c23;--lc-sup2:#1b222a;--lc-borda:#2a323c;--lc-borda-f:#3a4450;--lc-txt:#e6e8eb;--lc-txt2:#a8b0ba;--lc-txt3:#7c8591;
        --lc-marca:#d4703f;--lc-marca-s:rgba(212,112,63,.16);--lc-ok:#4caf7a;--lc-ok-s:rgba(76,175,122,.14);--lc-at:#d69e3c;--lc-at-s:rgba(214,158,60,.14);--lc-crit:#e5534b;--lc-crit-s:rgba(229,83,75,.15);--lc-neu-s:rgba(124,133,145,.16)}
      #section-cenarios.lc .section-title{font-family:inherit;font-size:24px;font-weight:600;letter-spacing:-.01em}
      #cenSimples{display:flex;flex-direction:column;gap:24px;margin-bottom:24px}
      .lc-resposta{margin:0;font-size:16px;line-height:1.5;color:var(--lc-txt);max-width:1100px}.lc-resposta strong{font-weight:600}.lc-resposta.critico strong{color:var(--lc-crit)}
      .lc-prem{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--lc-txt2);margin-top:-12px}
      .lc-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:12px}
      .lc-kpi{background:var(--lc-sup);border:1px solid var(--lc-borda);border-radius:6px;padding:12px 16px;display:flex;flex-direction:column;gap:4px;min-width:0}
      .lc-kpi-rot{font-size:12px;color:var(--lc-txt2)}.lc-kpi-val{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lc-kpi-val.critico{color:var(--lc-crit)}.lc-kpi-val.ok{color:var(--lc-ok)}.lc-kpi-val.atencao{color:var(--lc-at)}.lc-kpi-det{font-size:12px;color:var(--lc-txt3);min-height:16px}
      .lc-secao{background:var(--lc-sup);border:1px solid var(--lc-borda);border-radius:6px}
      .lc-secao-cab{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid var(--lc-borda);flex-wrap:wrap}
      .lc-secao-cab h2{margin:0;font-size:16px;font-weight:600;letter-spacing:-.01em}.lc-desc{font-size:12px;color:var(--lc-txt2)}
      .lc-corpo{padding:16px}.lc-rolagem{overflow:auto}
      .lc-tabela{width:100%;border-collapse:collapse;font-size:14px}
      .lc-tabela th,.lc-tabela td{height:36px;padding:0 12px;border-bottom:1px solid var(--lc-borda);text-align:left;white-space:nowrap}
      .lc-tabela td.quebra{white-space:normal;min-width:240px;color:var(--lc-txt2);padding-top:6px;padding-bottom:6px}
      .lc-tabela th{background:var(--lc-sup2);font-weight:500;color:var(--lc-txt2);font-size:12px}
      .lc-tabela .num{text-align:right;font-variant-numeric:tabular-nums}
      .lc-tabela tbody tr:nth-child(even) td{background:var(--lc-sup2)}.lc-tabela tbody tr:hover td{background:var(--lc-marca-s)}
      .lc-tabela tbody tr.sel td{background:var(--lc-marca-s)}.lc-tabela tbody tr.sel td:first-child{box-shadow:inset 3px 0 0 var(--lc-marca)}
      .lc-tabela strong{font-weight:600}.lc-tabela .ok{color:var(--lc-ok)}.lc-tabela .critico{color:var(--lc-crit)}
      .lc-selo{display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap;vertical-align:middle}
      .lc-selo::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
      .lc-selo.ok{color:var(--lc-ok);background:var(--lc-ok-s)}.lc-selo.critico{color:var(--lc-crit);background:var(--lc-crit-s)}.lc-selo.atencao{color:var(--lc-at);background:var(--lc-at-s)}.lc-selo.neutro{color:var(--lc-txt2);background:var(--lc-neu-s)}
      .lc-nota{margin:0;padding:8px 16px 12px;font-size:12px;color:var(--lc-txt3)}
      #cenDetalhes summary{list-style:none;cursor:pointer}#cenDetalhes summary::-webkit-details-marker{display:none}#cenDetalhes:not([open]) summary{border-bottom:0}
      .lc-ver{display:inline-flex;align-items:center;border:1px solid var(--lc-borda);background:var(--lc-sup);color:var(--lc-txt2);border-radius:999px;padding:3px 10px;font-size:12px}
      #cenDetalhes .cen-melhor{display:none}`;
    document.head.appendChild(s);
  }

  const orig = root.CENARIOS.desenhar;
  root.CENARIOS.desenhar = novo => { if (novo) ctx = novo; const r = orig(novo); estrutura(); montar(); return r; };
  root.CENSIMPLES = { montar, calcular: () => (ctx ? calcular() : []), get ctx() { return ctx; } };
})(window);

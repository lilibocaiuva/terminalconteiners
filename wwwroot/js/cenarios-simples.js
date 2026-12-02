/* Simulações de prazo para leigos (onda 4, 01/12/2026). Só entra com RECURSOS.cenariosSimples = true em config.js.
 * Quem recebe a informação não é da área: em cima, a recomendação da Lume em três números; depois, uma "corrida até a entrega"
 * contra o prazo do contrato; depois, um cartão por cenário em linguagem simples. A tela técnica de antes (tabela, gráfico e
 * o editor de cenários) continua inteira dentro de "Ver detalhes técnicos". Os números são os mesmos: PCP.cenario() do calc.js.
 * Abre "vagas" (#cenVagaRisco, #cenVagaSugestoes) para os recursos de chance de prazo e de sugestões preencherem.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.cenariosSimples) || !root.CENARIOS) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const din = v => { if (!isFinite(v)) return "–"; const a = Math.abs(v), s = v < 0 ? "− " : ""; return a >= 1e6 ? `${s}R$ ${(a / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} mi` : `${s}R$ ${Math.round(a / 1e3).toLocaleString("pt-BR")} mil`; };
  const LS = "pcp_tbn_cenarios_v1";
  // nome e frase de cada cenário em português do dia a dia
  const AMIGO = {
    S0: { ic: "🐢", nome: "Seguir como está", txt: "Não mudamos nada na obra." },
    S1: { ic: "⏰", nome: "Hora extra", txt: "A equipe trabalha 2 horas a mais por dia nas 5 tarefas que seguram a obra." },
    S2: { ic: "👷", nome: "Segunda equipe", txt: "Uma segunda equipe entra nas 5 tarefas que seguram a obra." },
    S3: { ic: "🔀", nome: "Misto", txt: "Hora extra em 2 tarefas e segunda equipe em outras 3." },
    LV: { ic: "🔁", nome: "Mudar a ordem", txt: "A pintura começa sem esperar os acabamentos, com hora extra em 3 tarefas." }
  };
  const amigo = c => AMIGO[c.id] || { ic: "🧪", nome: c.nome, txt: c.desc || "Cenário montado pela equipe." };
  let ctx = null, obs = null, timer = null;

  const lista = () => { try { const c = JSON.parse(localStorage.getItem(LS)); if (Array.isArray(c) && c.length) return c; } catch (e) { /* padrão */ } return root.CENARIOS.PADRAO(); };

  function calcular() {
    const { M, P, D, R } = ctx, base = R && R.PV ? R.PV : P.previsao(M, D), s0 = P.previsaoNivelada(M, D, { base });
    return lista().map(c => ({ c, r: P.cenario(M, D, c, { base, s0 }) }));
  }

  function prazo(r) {
    if (r.atrasoContrato > 0) return { cls: "ruim", txt: `${r.atrasoContrato} dias úteis atrasada` };
    if (r.atrasoContrato < 0) return { cls: "bom", txt: `${-r.atrasoContrato} dias úteis antes do prazo` };
    return { cls: "bom", txt: "no dia do prazo" };
  }

  function montar() {
    if (!ctx || !ctx.M) return; const alvo = $("#cenSimples"); if (!alvo) return;
    const res = calcular(), s0 = res.find(x => x.c.id === "S0") || res[0];
    const melhor = res.filter(x => x.c.id !== "S0").sort((a, b) => b.r.saldo - a.r.saldo)[0] || s0;
    const contrato = ctx.P.ymd(ctx.M.P.data_contratual_entrega), hoje = ctx.D;
    const m = melhor.r, a = amigo(melhor.c), pz = prazo(m), retorno = m.custoAdicional > 0 ? (m.multaEvitada + m.ganhoOperacional + m.admLocal) / m.custoAdicional : NaN;

    // corrida até a entrega: régua do dia de hoje até a entrega mais tardia
    const fimMax = res.reduce((x, y) => (y.r.dataFim > x ? y.r.dataFim : x), contrato), dias = Math.max(1, ctx.P.diasEntre(hoje, fimMax) * 1.12); // folga à direita para a data da última barra caber
    const pos = d => Math.max(0, Math.min(100, 100 * ctx.P.diasEntre(hoje, d) / dias));
    const corrida = res.map(({ c, r }) => { const f = amigo(c), p = prazo(r), rec = c.id === melhor.c.id;
      return `<div class="cs-linha${rec ? " rec" : ""}"><div class="cs-rot">${f.ic} ${esc(f.nome)}${rec ? ' <span class="cs-selo">recomendado</span>' : ""}</div>
        <div class="cs-trilho"><div class="cs-barra ${p.cls}" style="width:${pos(r.dataFim).toFixed(1)}%"><span>${dbr(r.dataFim)}</span></div></div></div>`; }).join("");

    alvo.innerHTML = `
      <div class="cs-hero">
        <div class="cs-hero-t"><span class="cs-lamp">💡</span><div><small>A Lume recomenda</small><h2>${a.ic} ${esc(a.nome)}</h2><p>${esc(a.txt)}</p></div></div>
        <div class="cs-nums">
          <div class="cs-num"><span class="cs-ic">📅</span><b>${dbr(m.dataFim)}</b><small>entrega · <span class="${pz.cls}">${pz.txt}</span></small></div>
          <div class="cs-num"><span class="cs-ic">💰</span><b>${din(m.custoAdicional)}</b><small>quanto custa fazer</small></div>
          <div class="cs-num"><span class="cs-ic">✅</span><b>${din(m.saldo)}</b><small>sobra para a empresa${isFinite(retorno) ? ` · cada R$ 1 investido volta R$ ${retorno.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}` : ""}</small></div>
        </div>
      </div>
      <div id="cenVagaRisco"></div>
      <div class="card glass cs-card"><div class="card-header"><h3>🏁 Quem chega antes do prazo?</h3></div>
        <div class="cs-corrida"><div class="cs-regua"><span>hoje · ${dbr(hoje)}</span></div>${corrida}
          <div class="cs-contrato" style="left:calc(20px + var(--rot) + (100% - 40px - var(--rot)) * ${(pos(contrato) / 100).toFixed(4)})"><span>prazo do contrato<br><b>${dbr(contrato)}</b></span></div></div>
        <p class="cs-leg"><span class="bom">■</span> entrega antes do prazo &nbsp; <span class="ruim">■</span> entrega depois do prazo (paga multa)</p></div>
      <div id="cenVagaSugestoes"></div>
      <div class="cs-grade">${res.map(({ c, r }) => { const f = amigo(c), p = prazo(r), rec = c.id === melhor.c.id;
        return `<div class="cs-cen${rec ? " rec" : ""}"><div class="cs-cen-t"><span>${f.ic}</span><b>${esc(f.nome)}</b>${rec ? '<span class="cs-selo">recomendado</span>' : ""}</div><p>${esc(f.txt)}</p>
          <ul><li>📅 <b>${dbr(r.dataFim)}</b> · <span class="${p.cls}">${p.txt}</span></li><li>💰 custa <b>${din(r.custoAdicional)}</b></li>
          <li>${r.saldo > 0 ? "✅" : r.saldo < 0 ? "⚠️" : "➖"} sobra <b>${din(r.saldo)}</b>${r.multa > 0 ? ` · multa de ${din(r.multa)}` : ""}</li></ul></div>`; }).join("")}</div>
      <p class="cs-nota">"Sobra para a empresa" = multa que deixa de pagar + dias a mais de terminal operando + administração da obra economizada − custo da ação. Mesmas premissas do D12 do grupo.</p>`;
    alvo.dispatchEvent(new CustomEvent("cenarios:pronto", { bubbles: true, detail: { ctx, res, melhor } }));
  }

  function estrutura() {
    if ($("#cenSimples")) return;
    const box = $("#cenBox"); if (!box) return;
    const simples = document.createElement("div"); simples.id = "cenSimples";
    const det = document.createElement("details"); det.id = "cenDetalhes"; det.innerHTML = "<summary>🔧 Ver detalhes técnicos e montar outro cenário <small>(equipe de engenharia)</small></summary>";
    box.parentNode.insertBefore(simples, box); box.parentNode.insertBefore(det, box); det.appendChild(box);
    const sub = document.querySelector("#section-cenarios .section-sub"); if (sub) sub.textContent = "Qual saída recupera o prazo, quanto custa e quanto volta para a empresa.";
    // quando a equipe edita um cenário nos detalhes, a parte simples acompanha
    obs = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(montar, 150); }); obs.observe(box, { childList: true });
    const s = document.createElement("style");
    s.textContent = `#cenSimples{display:flex;flex-direction:column;gap:16px;margin-bottom:16px}
      .cs-hero{border-radius:14px;padding:20px;background:linear-gradient(135deg,rgba(22,163,74,.14),rgba(22,163,74,.04));border:1px solid rgba(22,163,74,.35);display:flex;flex-direction:column;gap:16px}
      .cs-hero-t{display:flex;gap:14px;align-items:flex-start}.cs-lamp{font-size:30px;line-height:1}.cs-hero-t small{color:var(--text-secondary);font-weight:600;text-transform:uppercase;letter-spacing:.04em;font-size:11px}
      .cs-hero h2{margin:2px 0 4px;font-size:24px}.cs-hero p{margin:0;color:var(--text-secondary)}
      .cs-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .cs-num{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}
      .cs-num b{font-size:26px;line-height:1.15}.cs-num small{font-size:12.5px;color:var(--text-secondary)}.cs-ic{font-size:20px}
      .bom{color:#16a34a;font-weight:600}.ruim{color:#dc2626;font-weight:600}
      .cs-card{padding:0}.cs-corrida{position:relative;padding:8px 20px 20px;--rot:190px}
      .cs-regua{margin-left:var(--rot);font-size:11.5px;color:var(--text-tertiary);padding-bottom:6px}
      .cs-linha{display:flex;align-items:center;height:38px}.cs-rot{width:var(--rot);flex:none;font-size:13.5px;font-weight:500}.cs-linha.rec .cs-rot{font-weight:700}
      .cs-trilho{flex:1;height:22px;border-radius:11px;background:var(--surface-2);position:relative}
      .cs-barra{height:100%;border-radius:11px;position:relative;min-width:6px;transition:width .4s}.cs-barra.bom{background:linear-gradient(90deg,rgba(22,163,74,.35),#16a34a)}.cs-barra.ruim{background:linear-gradient(90deg,rgba(220,38,38,.35),#dc2626)}
      .cs-barra span{position:absolute;right:-4px;top:50%;transform:translate(100%,-50%);font-size:12px;font-weight:600;white-space:nowrap;color:var(--text)}
      .cs-linha.rec .cs-trilho{box-shadow:0 0 0 2px #16a34a}
      .cs-contrato{position:absolute;top:30px;bottom:14px;width:0;border-left:2px dashed var(--text);}
      .cs-contrato span{position:absolute;top:-30px;left:6px;font-size:11px;line-height:13px;white-space:nowrap;color:var(--text-secondary)}
      .cs-leg{margin:0;padding:0 20px 14px;font-size:12px;color:var(--text-secondary)}
      .cs-selo{display:inline-block;background:#16a34a;color:#fff;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:middle}
      .cs-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
      .cs-cen{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:6px}
      .cs-cen.rec{border:2px solid #16a34a}.cs-cen-t{display:flex;align-items:center;gap:8px;font-size:15px}.cs-cen-t span:first-child{font-size:22px}
      .cs-cen p{margin:0;font-size:13px;color:var(--text-secondary);min-height:36px}.cs-cen ul{margin:4px 0 0;padding:0;list-style:none;font-size:13px;display:flex;flex-direction:column;gap:4px}
      .cs-nota{margin:0;font-size:12px;color:var(--text-tertiary)}
      #cenDetalhes{margin-top:8px;border:1px solid var(--border);border-radius:12px;padding:10px 14px;background:var(--surface)}
      #cenDetalhes summary{cursor:pointer;font-weight:600;font-size:14px}#cenDetalhes summary small{font-weight:400;color:var(--text-tertiary)}
      #cenDetalhes[open] summary{margin-bottom:12px}
      @media(max-width:900px){.cs-nums{grid-template-columns:1fr}.cs-corrida{--rot:120px}}`;
    document.head.appendChild(s);
  }

  const orig = root.CENARIOS.desenhar;
  root.CENARIOS.desenhar = novo => { if (novo) ctx = novo; const r = orig(novo); estrutura(); montar(); return r; };
  root.CENSIMPLES = { montar, calcular: () => (ctx ? calcular() : []), get ctx() { return ctx; }, AMIGO };
})(window);

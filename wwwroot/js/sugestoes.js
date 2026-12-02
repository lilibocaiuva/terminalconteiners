/* Copiloto que sugere ação (02/12/2026). Chave RECURSOS.copilotoAcoes em config.js.
 * Testa, com PCP.cenario() (premissas do D12, canteiro limitado a 185 pessoas), o efeito de cada ação em cada tarefa que falta:
 *   hora extra de 1 ou 2 h, segunda equipe, ou as duas. Mostra as três melhores e procura a melhor combinação.
 * Tarefas de duração FIXA (ex.: A37 vistorias e AVCB, A38 partida assistida) ficam de fora: mais gente não encurta o prazo delas.
 * A busca da combinação é heurística (melhora passo a passo a partir de vários pontos, inclusive os cenários prontos):
 *   a tela diz "melhor combinação encontrada", não "ótima". As contas são locais; a IA só recebe o resultado no resumo do Copiloto.
 */
(function (root) {
  "use strict";
  const OPS = [{ he: 1 }, { he: 2 }, { frente: true }, { he: 2, frente: true }];
  const candidatas = (M, base) => M.acts.filter(a => !a.fixa && base.by[a.id].estado !== "concluída").map(a => a.id);

  function preparar(M, P, D, PV) { const base = PV || P.previsao(M, D), s0 = P.previsaoNivelada(M, D, { base }); return { M, P, D, base, s0, calc: acoes => P.cenario(M, D, { acoes, semDependencia: [] }, { base, s0 }) }; }
  // melhor ação isolada de cada tarefa (só as que adiantam a entrega e se pagam)
  function isoladas(k) {
    return candidatas(k.M, k.base).map(id => OPS.map(o => ({ id, nome: k.M.A[id].nome, o, r: k.calc({ [id]: o }) })).filter(x => x.r.recuperados > 0 && x.r.saldo > 0).sort((a, b) => b.r.saldo - a.r.saldo)[0])
      .filter(Boolean).sort((a, b) => b.r.saldo - a.r.saldo);
  }
  function combinar(k, partidas) {
    const ids = candidatas(k.M, k.base); let melhor = null;
    [{}].concat(partidas || []).forEach(p => {
      let ac = {}; Object.keys(p).filter(id => ids.includes(id) && (p[id].he || p[id].frente)).forEach(id => { ac[id] = p[id]; });
      let r = k.calc(ac);
      for (let passo = 0; passo < 25; passo++) {
        let g = null;
        ids.forEach(id => OPS.concat(ac[id] ? [null] : []).forEach(o => { const c = Object.assign({}, ac); if (o) c[id] = o; else delete c[id]; const x = k.calc(c); if (x.saldo > (g ? g.r.saldo : r.saldo) + 1) g = { c, r: x }; }));
        if (!g) break; ac = g.c; r = g.r;
      }
      if (!melhor || r.saldo > melhor.r.saldo) melhor = { acoes: ac, r };
    });
    return melhor;
  }
  root.SUGESTOES = { preparar, isoladas, combinar, candidatas };
  if (typeof module !== "undefined" && module.exports) module.exports = root.SUGESTOES;

  // ---------- telas ----------
  if (typeof document === "undefined" || !(root.RECURSOS && root.RECURSOS.copilotoAcoes)) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const rs = v => (v < 0 ? "− " : "") + "R$ " + Math.abs(Math.round(v)).toLocaleString("pt-BR");
  const acaoTxt = o => [o.frente ? "segunda equipe" : "", o.he ? `${o.he} h extra${o.he > 1 ? "s" : ""} por dia` : ""].filter(Boolean).join(" + ");
  const contra = r => r.atrasoContrato > 0 ? `${r.atrasoContrato} du além do contrato` : r.atrasoContrato < 0 ? `${-r.atrasoContrato} du antes do contrato` : "no prazo do contrato";
  const FONTE = "cenário com as premissas do D12 (tabelas 01, 03 a 07 e 16), canteiro limitado a 185 pessoas";
  let ctx = null, memo = null;
  const dados = () => { if (!ctx || !ctx.M) return null; if (!memo || memo.M !== ctx.M || memo.D !== ctx.D) { const k = preparar(ctx.M, ctx.P, ctx.D, ctx.R && ctx.R.PV); memo = { M: ctx.M, D: ctx.D, k, top: isoladas(k).slice(0, 3), comb: null }; } return memo; };
  const prontos = () => { const pad = root.CENARIOS ? root.CENARIOS.PADRAO() : []; return pad.filter(c => !(c.semDependencia || []).length).map(c => c.acoes || {}); };

  function htmlTop(d) {
    if (!d.top.length) return `<p class="sg-vazio">Na data escolhida, nenhuma ação isolada adianta a entrega e se paga.</p>`;
    return `<div class="sg-rolagem"><table class="lc-tabela data-table"><thead><tr><th>Tarefa</th><th>Ação</th><th class="num">Adianta</th><th class="num">Custa</th><th class="num">Saldo</th></tr></thead><tbody>` +
      d.top.map(x => `<tr><td style="white-space:normal"><b>${esc(x.id)}</b> ${esc(x.nome)}</td><td style="white-space:normal">${esc(acaoTxt(x.o))}</td><td class="num">${x.r.recuperados} du</td><td class="num">${rs(x.r.custoAdicional)}</td><td class="num"><b>${rs(x.r.saldo)}</b></td></tr>`).join("") + `</tbody></table></div>`;
  }
  function htmlComb(d) {
    const { acoes, r } = d.comb;
    return `<p><b>Melhor combinação encontrada:</b> entrega em <b>${dbr(r.dataFim)}</b> (${contra(r)}), custo de ${rs(r.custoAdicional)} e saldo de <b>${rs(r.saldo)}</b>.</p><ul>` +
      Object.keys(acoes).sort().map(id => `<li><b>${esc(id)}</b> ${esc(ctx.M.A[id].nome)}: ${esc(acaoTxt(acoes[id]))}</li>`).join("") + `</ul>`;
  }
  function ligar(alvo) {
    const b = alvo.querySelector("[data-comb]"), s = alvo.querySelector(".sg-comb"); if (!b) return;
    b.onclick = () => { b.disabled = true; s.textContent = "Testando as combinações…"; setTimeout(() => { const d = dados(); if (!d.comb) d.comb = combinar(d.k, prontos()); s.innerHTML = htmlComb(d); b.disabled = false; }, 40); };
  }
  const htmlLista = d => (d.top.length ? `<p style="margin:0 0 6px">Efeito de cada ação sozinha (os dias não se somam):</p><ol style="margin:0;padding-left:18px">` + d.top.map(x => `<li style="margin-bottom:6px"><b>${esc(x.id)} ${esc(x.nome)}</b>: ${esc(acaoTxt(x.o))}. Adianta ${x.r.recuperados} dias úteis, custa ${rs(x.r.custoAdicional)}, saldo de ${rs(x.r.saldo)}.</li>`).join("") + `</ol>` : htmlTop(d));
  const corpo = (d, lista) => (lista ? htmlLista(d) : htmlTop(d)) + `<div class="sg-acao"><button class="btn btn-ghost btn-xs" type="button" data-comb>Procurar a melhor combinação</button></div><div class="sg-comb">${d.comb ? htmlComb(d) : ""}</div>`;

  function naTela() { // seção em Simulações de prazo
    const v = document.getElementById("cenVagaSugestoes"), d = v && dados(); if (!d) return;
    v.innerHTML = `<section class="lc-secao"><div class="lc-secao-cab"><h2>Ações sugeridas (canteiro até 185 pessoas)</h2><span class="lc-desc">O efeito de cada ação sozinha; os dias não se somam.</span></div>${corpo(d)}<p class="lc-nota">Fonte: ${esc(FONTE)}. Tarefas de duração fixa (vistorias, licenças, partida assistida) ficam de fora: mais gente não as encurta.</p></section>`;
    ligar(v);
  }
  function noCopiloto() { // botão e resposta local no painel do Copiloto (funciona mesmo sem cota de IA)
    const ex = document.querySelector("#copPainel .cop-ex"); if (!ex || document.getElementById("sgBtn")) return;
    const b = document.createElement("button"); b.id = "sgBtn"; b.type = "button"; b.className = "btn btn-primary btn-xs"; b.textContent = "O que fazer para recuperar o prazo?"; ex.prepend(b);
    b.onclick = () => { const d = dados(); if (!d) return; const s = document.getElementById("copSaida"), r = document.getElementById("copResp"); s.style.display = "block"; r.innerHTML = corpo(d, true); document.getElementById("copFonte").textContent = "Fonte: " + FONTE; ligar(r); };
  }
  if (root.COPILOTO) {
    const at = root.COPILOTO.atualizar, mr = root.COPILOTO.montarResumo;
    root.COPILOTO.atualizar = n => { ctx = n; const r = at(n); noCopiloto(); return r; };
    root.COPILOTO.montarResumo = () => { const t = mr(), d = dados(); if (!t || !d || !d.top.length) return t;
      return t + `\n\n[ações sugeridas para recuperar o prazo · ${FONTE}; data de status ${dbr(d.D)}]\nefeito de cada ação sozinha (os dias não se somam): ` +
        d.top.map(x => `${x.id} ${x.nome}: ${acaoTxt(x.o)} adianta ${x.r.recuperados} dias úteis, custa ${rs(x.r.custoAdicional)}, saldo ${rs(x.r.saldo)}`).join("; ") +
        (d.comb ? `; melhor combinação encontrada: ${Object.keys(d.comb.acoes).map(id => id + " " + acaoTxt(d.comb.acoes[id])).join(", ")}; entrega ${dbr(d.comb.r.dataFim)}, custo ${rs(d.comb.r.custoAdicional)}, saldo ${rs(d.comb.r.saldo)}` : ""); };
  }
  document.addEventListener("cenarios:pronto", naTela);
  const s = document.createElement("style");
  s.textContent = `.sg-rolagem{overflow:auto}.sg-acao{padding:12px 16px}.sg-comb{padding:0 16px;font-size:14px;line-height:1.5}.sg-comb:not(:empty){padding-bottom:8px}.sg-comb p{margin:0 0 6px}.sg-comb ul{margin:0;padding-left:18px}.sg-vazio{margin:0;padding:12px 16px;font-size:14px}
    #copResp .sg-acao{padding:10px 0}#copResp .sg-comb{padding:0}#copResp .data-table th,#copResp .data-table td{padding:6px!important;font-size:12px;height:auto}`;
  document.head.appendChild(s);
})(typeof window !== "undefined" ? window : globalThis);

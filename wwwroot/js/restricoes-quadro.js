/* Quadro de restrições (Last Planner, lookahead) — onda 4, 01/12/2026. Só entra com RECURSOS.quadroRestricoes = true em config.js.
 * Na tela "Planejamento semanal", acima da tabela de restrições: um quadro com quatro colunas (vencidas, vencem em 15 dias,
 * em aberto no prazo, removidas). Arrastar um cartão para "Removidas" (ou clicar em "marcar como removida") grava uma linha nova
 * na tabela 22 com status REMOVIDA e a data de remoção = data de status, em nome de quem entrou. É a regra que o sistema já usa:
 * "vale a última linha lançada" (PCP.restricoes). Desfazer: tela Auditoria (apaga a linha lançada pela tela).
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.quadroRestricoes)) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const ICONE = { MATERIAL: "📦", EQUIPE: "👷", EQUIPAMENTO: "🚜", PROJETO: "📐", LICENCA: "📄" };
  const NOME = { MATERIAL: "material", EQUIPE: "equipe", EQUIPAMENTO: "equipamento", PROJETO: "projeto", LICENCA: "licença" };
  let ctx = null, gravando = false;
  if (root.COPILOTO && root.COPILOTO.atualizar) { const o = root.COPILOTO.atualizar; root.COPILOTO.atualizar = n => { ctx = n; const r = o(n); desenhar(); return r; }; }

  function cartao(r, coluna) {
    const ic = ICONE[r.tipo] || "⚠️", rem = coluna === "removidas";
    const chip = r.vencida ? `<span class="rq-chip ruim">atrasada ${r.diasAtraso} dias</span>` : r.proxima ? `<span class="rq-chip aviso">vence ${dbr(r.nec)}</span>` : rem ? `<span class="rq-chip bom">resolvida</span>` : `<span class="rq-chip">até ${dbr(r.nec)}</span>`;
    return `<div class="rq-cartao" ${rem ? "" : `draggable="true"`} data-id="${esc(r.id)}" title="${esc(r.atividade || "")}">
      <div class="rq-top"><span class="rq-ic" aria-hidden="true">${ic}</span><b>${esc(r.id)}</b>${r.status === "BLOQUEIA" ? '<span class="rq-chip ruim">bloqueia</span>' : ""}${chip}</div>
      <div class="rq-atv">Falta <b>${esc(NOME[r.tipo] || r.tipo.toLowerCase())}</b> para <b>${esc(r.ida)}</b> · ${esc(r.atividade || "")}</div>
      <div class="rq-pe"><span>👤 ${esc(r.resp || "—")}</span>${rem ? "" : `<button class="rq-ok" type="button" data-ok="${esc(r.id)}" title="Marcar como removida">✓ resolvida</button>`}</div></div>`;
  }

  function desenhar() {
    if (!ctx || !ctx.R || !ctx.R.RE) return;
    const alvo = garantir(); if (!alvo) return;
    const RE = ctx.R.RE, abertas = RE.filter(r => r.aberta);
    const col = {
      vencidas: abertas.filter(r => r.vencida),
      proximas: abertas.filter(r => !r.vencida && r.proxima),
      abertas: abertas.filter(r => !r.vencida && !r.proxima),
      removidas: RE.filter(r => !r.aberta).slice(-8).reverse()
    };
    const CAB = { vencidas: ["🔥", "Atrasadas", "a data passou e a tarefa não pode começar"], proximas: ["⏳", "Vencem em 15 dias", "resolver esta semana"], abertas: ["📋", "Em aberto, no prazo", "acompanhar"], removidas: ["✅", "Resolvidas", "arraste um cartão para cá"] };
    alvo.innerHTML = `<div class="card-header"><h3>🧱 O que impede as próximas tarefas de começar</h3></div>
      <p class="rq-como">Cada cartão é uma <b>restrição</b>: algo que falta (material, equipe, equipamento, projeto, licença) para uma tarefa poder começar. Resolveu? Arraste o cartão para <b>Resolvidas</b> ou clique em <b>✓ resolvida</b>. Fica registrado em nome de quem entrou, com a data de status (${dbr(ctx.D)}).</p>
      <div class="rq-quadro">${Object.keys(col).map(k => `<div class="rq-col rq-${k}" data-col="${k}"><div class="rq-cab"><span>${CAB[k][0]}</span><b>${CAB[k][1]}</b><span class="rq-n">${col[k].length}</span><small>${CAB[k][2]}</small></div>
        <div class="rq-lista">${col[k].map(r => cartao(r, k)).join("") || '<div class="rq-vazio">nada aqui</div>'}</div></div>`).join("")}</div>`;
    alvo.querySelectorAll(".rq-cartao[draggable]").forEach(c => c.addEventListener("dragstart", e => { e.dataTransfer.setData("text/plain", c.dataset.id); c.classList.add("arrastando"); }));
    alvo.querySelectorAll(".rq-cartao[draggable]").forEach(c => c.addEventListener("dragend", () => c.classList.remove("arrastando")));
    const dest = alvo.querySelector('[data-col="removidas"]');
    dest.addEventListener("dragover", e => { e.preventDefault(); dest.classList.add("alvo"); });
    dest.addEventListener("dragleave", () => dest.classList.remove("alvo"));
    dest.addEventListener("drop", e => { e.preventDefault(); dest.classList.remove("alvo"); remover(e.dataTransfer.getData("text/plain")); });
    alvo.querySelectorAll("[data-ok]").forEach(b => (b.onclick = () => remover(b.dataset.ok)));
  }

  async function remover(id) {
    if (!id || gravando || !ctx) return;
    const linha = ctx.M.g("22_restricoes").filter(r => r.id_restricao === id).pop(); if (!linha) return;
    if (!confirm(`Marcar a restrição ${id} (${linha.tipo_restricao} para ${linha.id_atividade}) como resolvida em ${dbr(ctx.D)}?\n\nIsso grava uma linha nova na tabela 22, em seu nome. Para desfazer, use a tela Auditoria.`)) return;
    const nova = {}; Object.keys(linha).forEach(k => { if (!k.startsWith("_")) nova[k] = linha[k]; });
    nova.status = "REMOVIDA"; nova.data_remocao = ctx.D;
    gravando = true;
    try {
      const r = await root.Store.adicionar("22_restricoes", [nova], "manual");
      if (root.APP) { root.APP.toast(r.inseridas ? `Restrição ${id} marcada como resolvida.` : `A restrição ${id} já estava registrada assim.`, r.inseridas ? "success" : "info"); await root.APP.recarregar(); }
    } catch (e) { if (root.APP) root.APP.toast(e.message.includes("Seu nome") ? "Para mover cartões, entre com o seu nome (não como visitante)." : "Não gravou: " + e.message, "error"); }
    finally { gravando = false; }
  }

  function garantir() {
    let alvo = $("#rqQuadro"); if (alvo) return alvo;
    const tab = $("#tRestr"); if (!tab) return null;
    const card = tab.closest(".card") || tab.parentNode;
    alvo = document.createElement("div"); alvo.id = "rqQuadro"; alvo.className = "card glass"; card.parentNode.insertBefore(alvo, card);
    const s = document.createElement("style");
    s.textContent = `#rqQuadro{margin-bottom:16px}.rq-como{margin:0 16px 10px;font-size:13px;color:var(--text-secondary)}
      .rq-quadro{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:0 16px 16px}
      .rq-col{background:var(--surface-2);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;min-height:160px;transition:box-shadow .15s}
      .rq-col.alvo{box-shadow:0 0 0 2px #16a34a inset}
      .rq-cab{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px}.rq-cab small{grid-column:1/-1;color:var(--text-tertiary);font-size:11.5px}
      .rq-n{background:var(--surface);border-radius:999px;padding:0 8px;font-size:12px;font-weight:700}
      .rq-vencidas .rq-cab b{color:#dc2626}.rq-proximas .rq-cab b{color:#b45309}.rq-removidas .rq-cab b{color:#16a34a}
      .rq-lista{display:flex;flex-direction:column;gap:8px;max-height:420px;overflow:auto}
      .rq-cartao{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:8px 10px;font-size:12.5px;display:flex;flex-direction:column;gap:4px;cursor:grab}
      .rq-cartao.arrastando{opacity:.5}.rq-removidas .rq-cartao{cursor:default;opacity:.85}
      .rq-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.rq-ic{font-size:16px}
      .rq-chip{font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:var(--surface-2);margin-left:auto}
      .rq-chip.ruim{background:rgba(220,38,38,.12);color:#dc2626}.rq-chip.aviso{background:rgba(245,158,11,.15);color:#b45309}.rq-chip.bom{background:rgba(22,163,74,.12);color:#16a34a}
      .rq-chip + .rq-chip{margin-left:0}.rq-atv{color:var(--text-secondary);line-height:1.35}
      .rq-pe{display:flex;justify-content:space-between;align-items:center;color:var(--text-tertiary)}
      .rq-ok{border:1px solid #16a34a;color:#16a34a;background:transparent;border-radius:6px;font-size:11px;padding:1px 6px;cursor:pointer}.rq-ok:hover{background:rgba(22,163,74,.1)}
      .rq-vazio{color:var(--text-tertiary);font-size:12px;text-align:center;padding:12px 0}
      @media(max-width:1100px){.rq-quadro{grid-template-columns:1fr 1fr}}`;
    document.head.appendChild(s);
    return alvo;
  }
  root.QUADRO_RESTRICOES = { desenhar };
})(window);

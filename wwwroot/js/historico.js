/* Tela "Histórico" (26/11/2026, J31): quem lançou ou removeu o quê, e quando — lida da tabela pcp.auditoria (supabase/auditoria.sql).
 * A tabela é preenchida só pelo gatilho do banco; o site apenas lê. Filtros por pessoa e por tabela.
 */
(function (root) {
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOMES = { rdo_mao_de_obra: "RDO · mão de obra", rdo_producao: "RDO · produção", equipamentos_apontamento: "Equipamentos", compras_pedidos: "Pedidos de compra", estoque_movimentos: "Estoque",
    custos_apropriados: "Custos", plano_semanal: "Plano semanal", restricoes: "Restrições", inspecoes_qualidade: "Inspeções (FVS)", ocorrencias_seguranca: "Segurança" };
  const nome = t => NOMES[t] || t.replace(/_/g, " ");
  const quando = s => { const d = new Date(s); return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); };
  const CHAVES = ["id_pacote", "id_lancamento", "id_pedido", "id_inspecao", "id_ocorrencia", "id_restricao", "id_equipamento", "data", "id_atividade", "funcao", "quantidade_executada", "valor_rs", "categoria", "status"];
  const resumo = d => CHAVES.filter(k => d && d[k] != null && d[k] !== "").slice(0, 5).map(k => `${k.replace(/^id_/, "")}: ${d[k]}`).join(" · ");
  let linhas = [], carregado = false;

  async function carregar() {
    const box = $("#histBox"); if (!box) return;
    if (!root.Store || !root.Store.client) { box.innerHTML = `<p class="section-sub">O histórico fica no banco na nuvem; no modo demonstração não há histórico.</p>`; return; }
    box.innerHTML = `<p class="section-sub">Carregando…</p>`;
    const { data, error } = await root.Store.client.from("auditoria").select("quando,tabela,operacao,lancado_por,id_registro,dados").order("quando", { ascending: false }).limit(1000);
    if (error) { box.innerHTML = `<p class="section-sub">Não foi possível ler o histórico: ${esc(error.message)}</p>`; return; }
    linhas = data || []; carregado = true; desenhar();
  }

  function desenhar() {
    const box = $("#histBox"); if (!box || !carregado) return;
    const pessoas = [...new Set(linhas.map(l => l.lancado_por || "—"))].sort(), tabelas = [...new Set(linhas.map(l => l.tabela))].sort();
    const fp = $("#histPessoa") ? $("#histPessoa").value : "", ft = $("#histTabela") ? $("#histTabela").value : "";
    const vis = linhas.filter(l => (!fp || (l.lancado_por || "—") === fp) && (!ft || l.tabela === ft));
    const porPessoa = {}; linhas.filter(l => l.operacao === "INSERT").forEach(l => { const p = l.lancado_por || "—"; porPessoa[p] = (porPessoa[p] || 0) + 1; });
    box.innerHTML = `<div class="leigo"><h3>Em resumo</h3><div class="leigo-grade">` +
      Object.entries(porPessoa).sort((a, b) => b[1] - a[1]).map(([p, n]) => `<div class="leigo-bloco" style="border-left-color:#3b82f6"><div class="tit">👤 ${esc(p)}</div><div class="val" style="color:#3b82f6">${n}</div><div class="txt">lançamento(s) feitos pela tela</div></div>`).join("") +
      (Object.keys(porPessoa).length ? "" : `<div class="leigo-bloco" style="border-left-color:#94a3b8"><div class="txt">Nenhum lançamento registrado ainda. Tudo o que for lançado ou removido a partir de agora aparece aqui.</div></div>`) + `</div></div>` +
      `<div class="card glass"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
        <label>Pessoa <select id="histPessoa" class="select-input"><option value="">todas</option>${pessoas.map(p => `<option${p === fp ? " selected" : ""}>${esc(p)}</option>`).join("")}</select></label>
        <label>Tabela <select id="histTabela" class="select-input"><option value="">todas</option>${tabelas.map(t => `<option value="${esc(t)}"${t === ft ? " selected" : ""}>${esc(nome(t))}</option>`).join("")}</select></label>
        <button class="btn btn-ghost btn-xs" id="histAtualizar">↻ Atualizar</button><small>${vis.length} de ${linhas.length} registro(s)</small></div>
        <div style="overflow-x:auto"><table class="data-table"><thead><tr><th>Quando</th><th>Quem</th><th>O quê</th><th>Onde</th><th>Registro</th></tr></thead><tbody>` +
      (vis.length ? vis.map(l => `<tr><td>${esc(quando(l.quando))}</td><td>${esc(l.lancado_por || "—")}</td><td>${l.operacao === "INSERT" ? '<span class="chip green">lançou</span>' : '<span class="chip red">removeu</span>'}</td><td>${esc(nome(l.tabela))}</td><td><small>${esc(resumo(l.dados))}</small></td></tr>`).join("")
        : `<tr><td colspan="5">Nada a mostrar com estes filtros.</td></tr>`) + `</tbody></table></div><p class="section-sub" style="margin-top:8px">Fonte: tabela pcp.auditoria, preenchida só pelo gatilho do banco (cada inserção e remoção em qualquer tabela do pcp).</p></div>`;
    $("#histPessoa").onchange = desenhar; $("#histTabela").onchange = desenhar; $("#histAtualizar").onclick = carregar;
  }

  document.addEventListener("click", e => { const n = e.target.closest && e.target.closest('.nav-item[data-section="historico"]'); if (n) setTimeout(carregar, 50); });
  root.HISTORICO = { carregar };
})(window);

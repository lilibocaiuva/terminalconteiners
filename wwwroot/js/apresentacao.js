/* Onda 3, item 5 (26/11/2026): "Modo apresentação". Chave: RECURSOS.modoApresentacao (config.js).
 * Roteiro guiado dos 4 minutos ao vivo (boletim surpresa): (a) Seu nome → (b) RDO → (c) Gravar → (d) dashboard e 3D mudando →
 * (e) conferência dos controles → (f) remover lançamento de teste.
 * "Ensaio": lança um boletim fictício MARCADO como teste ("ENSAIO — remover"), mostra o painel mudando e o remove pelo hash, sem sujar a base.
 * Só usa o que já existe (Store.adicionar, APP.recarregar, APP.irPara); não altera as telas.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.modoApresentacao)) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const espera = ms => new Promise(r => setTimeout(r, ms));
  // "Sessão" = desde que o 🎬 foi aberto pela 1ª vez (com 1 min de folga). Assim o passo f) não apaga o que foi digitado antes de abrir o roteiro.
  let inicioSessao = null;
  const TAB_DEMO = ["rdo_mao_de_obra", "rdo_producao", "equipamentos_apontamento", "custos_apropriados", "compras_pedidos", "estoque_movimentos", "plano_semanal", "restricoes", "inspecoes_qualidade", "ocorrencias_seguranca"];
  let passo = 0;

  const PASSOS = [
    { t: "a) Seu nome", txt: "Escolha quem está lançando. Sem nome, o sistema não grava (fica registrado quem lançou).", ir: () => foco("lancar", "#nomeSel") },
    { t: "b) RDO do dia", txt: "Escolha a data e a atividade do boletim. A equipe prevista já vem preenchida: ajuste presentes, horas e a produção.", ir: () => foco("lancar", "#rdoBox") },
    { t: "c) Gravar", txt: "Clique em \"Salvar RDO do dia\". O aviso verde confirma, e os outros computadores recebem \"Novo lançamento\" na hora.", ir: () => foco("lancar", "#rdoS") || foco("lancar", "#rdoBox") },
    { t: "d) Painel e 3D mudam", txt: "O dashboard recalcula na hora (avanço, homens-hora, previsão). Depois, abra o Modelo 3D e mostre a obra.", ir: () => foco("dashboard", "#kpis"), extra: [["Abrir o 3D", () => foco("m3d", "#cv3")]] },
    { t: "e) Conferência", txt: "Mostre a tabela de conferência com os números de controle do dossiê (CONFERE / DIFERE).", ir: () => foco("dashboard", "#tConf"), extra: [["Semana de campo", () => foco("semana", "#semanaBox")]] },
    { t: "f) Remover o teste", txt: "Apague o que VOCÊ lançou desde que abriu este roteiro (🎬), para a base voltar ao estado anterior. O sistema mostra quantas linhas antes de apagar.", ir: () => removerDaSessao() },
  ];

  function estilo() {
    const s = document.createElement("style");
    s.textContent = `.apr-foco{outline:4px solid #f59e0b!important;outline-offset:4px;border-radius:10px;animation:aprPulso 1.2s ease-in-out 3}
      @keyframes aprPulso{0%,100%{outline-color:#f59e0b}50%{outline-color:rgba(245,158,11,.2)}}
      #aprPainel{position:fixed;left:16px;bottom:16px;z-index:9997;width:min(380px,calc(100vw - 32px));background:var(--bg-card,#111827);color:var(--text-primary,#e5e7eb);
        border:2px solid #f59e0b;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:14px;display:none}
      #aprPainel .apr-passos{display:flex;gap:4px;margin:8px 0}#aprPainel .apr-passos span{flex:1;height:6px;border-radius:3px;background:rgba(133,153,181,.3)}
      #aprPainel .apr-passos span.ok{background:#22c55e}#aprPainel .apr-passos span.at{background:#f59e0b}
      #aprPainel .apr-log{font-size:12px;margin-top:8px;max-height:150px;overflow:auto;line-height:1.6}`;
    document.head.appendChild(s);
  }
  function foco(secao, sel) {
    if (root.APP) root.APP.irPara(secao);
    const el = $(sel); if (!el) return false;
    setTimeout(() => { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("apr-foco"); setTimeout(() => el.classList.remove("apr-foco"), 4000); }, 120);
    return true;
  }
  function montar() {
    const tema = $("#themeToggle"); if (!tema || $("#aprBtn")) return;
    estilo();
    const b = document.createElement("button"); b.className = "navbar-btn"; b.id = "aprBtn"; b.title = "Modo apresentação (roteiro dos 4 minutos)"; b.innerHTML = '<i data-lucide="presentation"></i>'; b.setAttribute("aria-label", "Modo apresentação");
    tema.parentNode.insertBefore(b, tema);
    const p = document.createElement("div"); p.id = "aprPainel"; document.body.appendChild(p);
    b.onclick = () => { if (!inicioSessao) inicioSessao = new Date(Date.now() - 60e3).toISOString(); p.style.display = p.style.display === "none" || !p.style.display ? "block" : "none"; desenhar(); };
  }
  function desenhar(log) {
    const p = $("#aprPainel"), s = PASSOS[passo];
    p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="display:inline-flex;align-items:center;gap:6px"><i data-lucide="presentation"></i>Modo apresentação</b><button class="btn btn-ghost btn-xs" id="aprFechar" aria-label="Fechar"><i data-lucide="x"></i></button></div>
      <div class="apr-passos">${PASSOS.map((_, i) => `<span class="${i < passo ? "ok" : i === passo ? "at" : ""}"></span>`).join("")}</div>
      <div style="font-size:18px;font-weight:800;margin:4px 0">${esc(s.t)}</div><div style="font-size:14px;line-height:1.5">${esc(s.txt)}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn-ghost btn-xs" id="aprAnt"${passo ? "" : " disabled"}><i data-lucide="chevron-left"></i>Voltar</button>
        <button class="btn btn-primary btn-xs" id="aprIr">${passo === 5 ? "<i data-lucide='trash-2'></i>Remover apontamentos desta sessão" : "Mostrar na tela"}</button>
        ${(s.extra || []).map((x, i) => `<button class="btn btn-ghost btn-xs" data-extra="${i}">${esc(x[0])}</button>`).join("")}
        <button class="btn btn-ghost btn-xs" id="aprProx"${passo === PASSOS.length - 1 ? " disabled" : ""}>Próximo<i data-lucide="chevron-right"></i></button></div>
      <hr style="border:none;border-top:1px solid rgba(133,153,181,.25);margin:12px 0 8px">
      <button class="btn btn-ghost btn-xs" id="aprEnsaio" title="Lança um boletim fictício marcado como teste, mostra o painel mudando e remove em seguida"><i data-lucide="flask-conical"></i>Ensaio (lança e remove um boletim de teste)</button>
      <div class="apr-log" id="aprLog">${log || ""}</div>`;
    $("#aprFechar").onclick = () => { p.style.display = "none"; };
    $("#aprAnt").onclick = () => { passo = Math.max(0, passo - 1); desenhar(); PASSOS[passo].ir(); };
    $("#aprProx").onclick = () => { passo = Math.min(PASSOS.length - 1, passo + 1); desenhar(); if (passo < 5) PASSOS[passo].ir(); };
    $("#aprIr").onclick = () => s.ir();
    p.querySelectorAll("[data-extra]").forEach(x => x.onclick = () => s.extra[+x.dataset.extra][1]());
    $("#aprEnsaio").onclick = ensaio;
  }
  const escreve = t => { const l = $("#aprLog"); if (l) l.innerHTML += t + "<br>"; };

  // (f) remove o que esta pessoa lançou pela tela desde que abriu o site (só linhas origem = TELA; a base importada não pode ser apagada sem login)
  async function removerDaSessao() {
    const S = root.Store; if (!S || !S.client) return escreve("Sem banco na nuvem: nada a remover.");
    if (!S.nome) return escreve('Escolha "Seu nome" primeiro (só remove o que você lançou).');
    if (!inicioSessao) inicioSessao = new Date(Date.now() - 60e3).toISOString();
    const achados = [];
    for (const t of TAB_DEMO) {
      const { data } = await S.client.from(t).select("id,hash").eq("origem", "TELA").eq("lancado_por", S.nome).gte("lancado_em", inicioSessao);
      (data || []).forEach(r => achados.push({ t, ...r }));
    }
    if (!achados.length) return escreve("Nada lançado por " + esc(S.nome) + " nesta sessão.");
    if (!confirm(`Remover ${achados.length} lançamento(s) feitos por ${S.nome} nesta sessão (desde ${new Date(inicioSessao).toLocaleTimeString("pt-BR")})?`)) return;
    let n = 0;
    for (const t of [...new Set(achados.map(a => a.t))]) {
      const ids = achados.filter(a => a.t === t).map(a => a.id);
      const { data, error } = await S.client.from(t).delete().in("id", ids).eq("origem", "TELA").select("id");
      if (error) escreve("Erro em " + t + ": " + esc(error.message)); else n += data.length;
    }
    escreve(`${n} apontamento(s) removido(s).`);
    if (root.APP) await root.APP.recarregar(true);
  }

  // Ensaio: 1 linha de mão de obra + 1 de produção, na data de status, marcadas "ENSAIO — remover"; mede o painel antes/depois e remove pelo hash.
  async function ensaio() {
    const S = root.Store, A = root.APP; if (!S || !S.client || !A) return escreve("O ensaio precisa do banco na nuvem.");
    if (!S.nome) { foco("lancar", "#nomeSel"); return escreve('Escolha "Seu nome" primeiro (o ensaio também registra quem lançou).'); }
    const btn = $("#aprEnsaio"); btn.disabled = true; $("#aprLog").innerHTML = "";
    const D = A.D, hh = () => (A.M ? A.M.hhRows.filter(r => r.d <= D).reduce((s, r) => s + r.hn + r.he, 0) : 0);
    const mo = { data: D, id_atividade: "A09", funcao: "MON", efetivo_previsto: "1", efetivo_presente: "1", horas_normais: "8", horas_extras: "0" };
    const pr = { data: D, id_atividade: "A09", quantidade_executada: "0.01", ocorrencia: "", horas_perdidas_chuva: "0", horas_perdidas_equipamento: "0", horas_paradas_material: "0", hh_retrabalho: "0", observacao: "ENSAIO — remover" };
    const h1 = S.hashRow(mo), h2 = S.hashRow(pr);
    try {
      const antes = hh(); escreve(`1/4 Homens-hora até ${D.split("-").reverse().join("/")} antes: <b>${antes.toLocaleString("pt-BR")}</b>`);
      const a1 = await S.adicionar("15_rdo_mao_de_obra", [mo], "manual"), a2 = await S.adicionar("16_rdo_producao", [pr], "manual");
      if (a1.pendente || a2.pendente) { escreve("Sem internet: o ensaio ficou na fila. Remova depois, com internet."); return; }
      escreve(`2/4 Lançado (${a1.inseridas + a2.inseridas} linha(s) de teste, marcadas "ENSAIO — remover").`);
      await A.recarregar(true); A.irPara("dashboard");
      escreve(`3/4 Painel recalculado: homens-hora agora <b>${hh().toLocaleString("pt-BR")}</b> (+${(hh() - antes).toLocaleString("pt-BR")}).`);
      await espera(2500);
      const r1 = await S.client.from("rdo_mao_de_obra").delete().eq("hash", h1).eq("origem", "TELA").select("id");
      const r2 = await S.client.from("rdo_producao").delete().eq("hash", h2).eq("origem", "TELA").select("id");
      if (r1.error || r2.error) throw new Error((r1.error || r2.error).message);
      await A.recarregar(true);
      const fim = hh(); escreve(`4/4 Removido (${(r1.data || []).length + (r2.data || []).length} linha(s)). Homens-hora de volta a <b>${fim.toLocaleString("pt-BR")}</b> ${Math.abs(fim - antes) < 0.01 ? "· base igual à de antes" : "· diferente: confira"}.`);
    } catch (e) { escreve("Erro no ensaio: " + esc(e.message) + ". Use o passo f) para limpar."); }
    finally { btn.disabled = false; }
  }

  document.addEventListener("DOMContentLoaded", () => setTimeout(montar, 300));
  root.APRESENTACAO = { ensaio, removerDaSessao };
})(window);

/* Onda 3, item 1 (26/11/2026): "Ler boletim por foto" na tela Lançamentos. Chave: RECURSOS.fotoBoletim (config.js).
 * 1) a pessoa tira/escolhe a foto; 2) a Edge Function ler-boletim devolve os campos lidos (tabelas 15 a 24);
 * 3) os formulários abrem preenchidos, com os campos duvidosos em AMARELO; 4) nada é gravado até a pessoa revisar,
 * escolher "Seu nome" e clicar em "Gravar". As linhas gravadas levam lancado_por = nome e assistido_ia = true.
 * Não serve para digitar a semana de campo B1–B10 (essa é digitada pela equipe, R3).
 */
(function (root) {
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ligado = () => !!(root.RECURSOS && root.RECURSOS.fotoBoletim);
  const LIMIAR = 0.7; // confiança abaixo disso = amarelo
  let linhas = [], ocupado = false;

  function estilo() {
    if ($("#fotoCss")) return;
    const s = document.createElement("style"); s.id = "fotoCss";
    s.textContent = `.ia-duvida{background:#fef3c7!important;border-color:#f59e0b!important;color:#78350f!important}
      .foto-linha{border:1px solid var(--border-color,#334155);border-radius:12px;padding:12px;margin:10px 0}
      .foto-linha.fora{opacity:.45}.foto-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
      .foto-grade label{font-size:11px;opacity:.8;display:block}.foto-grade input{width:100%}
      .foto-prev{max-width:100%;max-height:260px;border-radius:10px;margin-top:8px}.foto-err{color:#dc2626;font-size:12px;margin-top:6px}`;
    document.head.appendChild(s);
  }

  // reduz a foto para no máximo 1600 px (mais rápido e dentro do limite da função)
  function reduzir(arq) {
    return new Promise((ok, erro) => {
      const img = new Image(), url = URL.createObjectURL(arq);
      img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.85)); };
      img.onerror = () => erro(new Error("Não consegui abrir esta imagem."));
      img.src = url;
    });
  }

  function montarPainel() {
    const sec = $("#section-lancar"); if (!sec || $("#fotoCard")) return;
    estilo();
    const btn = document.createElement("button"); btn.className = "btn btn-primary"; btn.id = "fotoBtn"; btn.innerHTML = '<i data-lucide="camera"></i>Ler boletim por foto';
    btn.style.marginLeft = "12px"; const cab = sec.querySelector(".section-header"); cab.appendChild(btn);
    const card = document.createElement("div"); card.className = "card glass"; card.id = "fotoCard"; card.style.cssText = "margin-bottom:16px;display:none";
    card.innerHTML = `<div class="card-header"><h3>Ler boletim por foto</h3></div>
      <div class="leigo" style="margin-bottom:10px"><div class="leigo-grade">
        <div class="leigo-bloco" style="border-left-color:#3b82f6"><div class="tit">1. Foto</div><div class="txt">Tire a foto do boletim reto e com boa luz.</div></div>
        <div class="leigo-bloco" style="border-left-color:#f59e0b"><div class="tit">2. Revise</div><div class="txt">A IA preenche os campos. Os <b>amarelos</b> são os que ela teve dúvida: confira.</div></div>
        <div class="leigo-bloco" style="border-left-color:#22c55e"><div class="tit">3. Grave</div><div class="txt">Só grava quando você clicar em <b>Gravar</b>, com o seu nome.</div></div></div></div>
      <p class="section-sub">Para boletins novos do dia a dia. A semana de campo (B1 a B10) continua sendo digitada pela equipe.</p>
      <input type="file" id="fotoArq" accept="image/*" capture="environment" class="select-input">
      <button class="btn btn-ghost" id="fotoLer" disabled>Ler a foto</button> <small id="fotoStatus"></small>
      <div><img id="fotoPrev" class="foto-prev" style="display:none" alt="foto do boletim"></div><div id="fotoRev"></div>`;
    sec.insertBefore(card, cab.nextSibling);
    btn.onclick = () => { card.style.display = card.style.display === "none" ? "" : "none"; };
    let dados = null;
    $("#fotoArq").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { dados = await reduzir(f); $("#fotoPrev").src = dados; $("#fotoPrev").style.display = ""; $("#fotoLer").disabled = false; $("#fotoStatus").textContent = ""; }
      catch (x) { $("#fotoStatus").textContent = x.message; }
    };
    $("#fotoLer").onclick = async () => {
      if (!dados || ocupado) return;
      if (!root.Store || !root.Store.client) return void ($("#fotoStatus").textContent = "A leitura por foto precisa do banco na nuvem (no modo demonstração não há IA).");
      ocupado = true; $("#fotoLer").disabled = true; $("#fotoStatus").textContent = "Lendo a foto… (10 a 30 segundos)";
      try {
        const { data, error } = await root.Store.client.functions.invoke("ler-boletim", { body: { imagem: dados.split(",")[1], mime: "image/jpeg" } });
        if (error) { let m = error.message; try { const j = await error.context.json(); m = j.erro || m; } catch (e) { /* sem corpo */ } throw new Error(m); }
        // campo vazio que tem valor padrão no formulário manual (ex.: horas perdidas = 0) recebe o padrão, mas fica AMARELO para a pessoa conferir
        linhas = (data.linhas || []).filter(l => root.FORMS.FORMS[l.tabela]).map(l => {
          const campos = root.FORMS.FORMS[l.tabela].campos, M = root.APP && root.APP.M, vazio = k => l.valores[k] == null || l.valores[k] === "";
          campos.forEach(c => { if (vazio(c.k) && c.def != null) { l.valores[c.k] = String(c.def); l.confianca[c.k] = 0.5; } });
          // J37: no 2º teste do B9 a IA juntou duas colunas ("1.3.2 A10" em id_atividade). Se o valor não existe na lista, mas um pedaço dele existe, usa o pedaço (amarelo).
          campos.filter(c => c.ref).forEach(c => { const ok = validosRef(c), v = String(l.valores[c.k] || ""); if (!v || !ok || ok.has(v)) return;
            const p = v.split(/[\s|/;,]+/).find(x => ok.has(x)); if (p) { l.valores[c.k] = p; l.confianca[c.k] = 0.5; } });
          // campos que o formulário manual preenche pela atividade (EAP, encarregado, unidade, zona): mesmo comportamento, em amarelo
          const a = M && M.A && M.A[l.valores.id_atividade], DE = { codigo_eap: a && a.eap, encarregado: a && a.enc !== "—" ? a.enc : "", unidade: a && a.un, id_zona: a && a.zona };
          campos.filter(c => c.de && vazio(c.k) && DE[c.k]).forEach(c => { l.valores[c.k] = String(DE[c.k]); l.confianca[c.k] = 0.5; });
          return { ...l, incluir: true };
        });
        $("#fotoStatus").textContent = linhas.length ? `${linhas.length} linha(s) lida(s). Nada foi gravado ainda.` : "A IA não encontrou linhas nesta foto.";
        revisar(data);
      } catch (x) { $("#fotoStatus").textContent = "Não deu certo: " + x.message; }
      finally { ocupado = false; $("#fotoLer").disabled = false; }
    };
  }

  // lista de valores válidos de um campo de referência (atividades, funções...), para marcar em amarelo o que não existe
  function validosRef(campo) {
    const FM = root.FORMS, T = (root.APP && root.APP.T) || {}; if (!campo.ref) return null;
    const [t, k] = FM.REF[campo.ref]; return new Set((T[t] || []).map(r => String(r[k])));
  }

  function revisar(data) {
    const FM = root.FORMS, box = $("#fotoRev"), T = (root.APP && root.APP.T) || {};
    if (!linhas.length) { box.innerHTML = ""; return; }
    box.innerHTML = linhas.map((l, i) => {
      const F = FM.FORMS[l.tabela], erros = FM.validar(l.tabela, l.valores, T).join(" · ");
      return `<div class="foto-linha${l.incluir ? "" : " fora"}" data-i="${i}"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <b>${esc(F.titulo)}</b><label style="font-size:12px"><input type="checkbox" data-inc="${i}"${l.incluir ? " checked" : ""}> incluir esta linha</label></div>
        <div class="foto-grade">${F.campos.map(c => {
          const v = l.valores[c.k] == null ? "" : l.valores[c.k], conf = l.confianca[c.k], ref = validosRef(c);
          const duvida = (v !== "" && conf < LIMIAR) || (v !== "" && ref && !ref.has(String(v))) || (v === "" && !c.opc && !c.auto && !c.de && !(c.def != null));
          return `<div><label>${esc(c.k)}${c.opc ? " (opcional)" : ""}</label><input class="select-input${duvida ? " ia-duvida" : ""}" data-i="${i}" data-k="${esc(c.k)}" value="${esc(v)}"${c.t === "date" ? ' placeholder="AAAA-MM-DD"' : ""}${c.opts ? ` list="fotoOp_${esc(c.k)}"` : ""} title="confiança da leitura: ${Math.round(100 * (conf || 0))}%"></div>`;
        }).join("")}</div>${erros ? `<div class="foto-err">${esc(erros)}</div>` : ""}</div>`;
    }).join("") +
      [...new Set(linhas.flatMap(l => FM.FORMS[l.tabela].campos.filter(c => c.opts)))].map(c => `<datalist id="fotoOp_${esc(c.k)}">${c.opts.filter(Boolean).map(o => `<option value="${esc(o)}">`).join("")}</datalist>`).join("") +
      (data && data.descartes && data.descartes.length ? `<p class="section-sub">Ignorado por não existir no dicionário: ${esc(data.descartes.join(", "))}</p>` : "") +
      `<div class="modal-footer" style="gap:8px"><small>Quem grava: <b>${esc((root.Store && root.Store.nome) || "escolha \"Seu nome\" no topo")}</b></small>
        <button class="btn btn-ghost" id="fotoDescartar">Descartar leitura</button><button class="btn btn-primary" id="fotoGravar">Gravar ${linhas.filter(l => l.incluir).length} linha(s)</button></div>`;
    box.querySelectorAll("input[data-k]").forEach(inp => inp.oninput = () => { const l = linhas[+inp.dataset.i]; l.valores[inp.dataset.k] = inp.value.trim(); l.confianca[inp.dataset.k] = 1; inp.classList.remove("ia-duvida"); });
    box.querySelectorAll("input[data-inc]").forEach(cb => cb.onchange = () => { linhas[+cb.dataset.inc].incluir = cb.checked; revisar(data); });
    $("#fotoDescartar").onclick = () => { linhas = []; box.innerHTML = ""; $("#fotoStatus").textContent = "Leitura descartada. Nada foi gravado."; };
    $("#fotoGravar").onclick = () => gravar(data);
  }

  async function gravar(data) {
    const FM = root.FORMS, T = (root.APP && root.APP.T) || {}, sel = linhas.filter(l => l.incluir), avisar = (m, t) => root.APP ? root.APP.toast(m, t) : alert(m);
    if (ocupado || !sel.length) return;
    if (!root.Store.nome) { avisar('Escolha "Seu nome" no topo de Lançamentos antes de gravar.', "warning"); return; }
    const problemas = sel.map(l => ({ l, e: FM.validar(l.tabela, l.valores, T) })), duros = problemas.filter(p => p.e.some(e => !/possível erro|confira/.test(e)));
    if (duros.length) { revisar(data); avisar(`${duros.length} linha(s) com campo obrigatório vazio ou inválido: corrija os avisos em vermelho (ou desmarque a linha).`, "warning"); return; }
    const avisos = problemas.flatMap(p => p.e); if (avisos.length && !confirm("Atenção:\n\n" + avisos.join("\n") + "\n\nGravar mesmo assim?")) return;
    ocupado = true;
    try {
      const porTabela = {}; sel.forEach(l => { (porTabela[l.tabela] ||= []).push({ ...l.valores }); });
      let ins = 0, dup = 0;
      for (const [t, ls] of Object.entries(porTabela)) { const r = await root.Store.adicionarAssistido(t, ls); ins += r.inseridas; dup += r.duplicadas; }
      avisar(`Gravado: ${ins} linha(s) lidas da foto e revisadas por ${root.Store.nome}` + (dup ? ` (${dup} já existiam)` : ""), "success");
      linhas = []; $("#fotoRev").innerHTML = ""; $("#fotoStatus").textContent = "Gravado.";
      if (root.APP) await root.APP.recarregar(true);
    } catch (x) { avisar("Erro ao gravar: " + x.message, "error"); } finally { ocupado = false; }
  }

  document.addEventListener("DOMContentLoaded", () => { if (ligado()) montarPainel(); });
  root.FOTO = { montarPainel };
})(window);

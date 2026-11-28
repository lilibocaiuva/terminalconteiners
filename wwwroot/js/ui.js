/* Camada de interface do redesign (27/11/2026). Só aparência e usabilidade: não lê nem grava dados, não calcula nada.
 * - ícones Lucide (<i data-lucide="...">), inclusive nos trechos que os outros js montam depois;
 * - tabelas: números à direita, ordenação por coluna, 10 linhas + "Ver mais";
 * - linhas "Fonte: ..." viram dica (ⓘ) no cabeçalho do cartão;
 * - modo Diretoria (blocos "Em resumo"), atalhos de data, painel de áreas do 3D.
 */
(function () {
  "use strict";
  const $ = s => document.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const guarda = (k, v) => { try { v === undefined ? null : localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };

  /* ---------- ícones ---------- */
  let agendado = false;
  function icones() {
    if (agendado) return; agendado = true;
    requestAnimationFrame(() => { agendado = false; if (window.lucide && document.querySelector("i[data-lucide]")) lucide.createIcons({ attrs: { "stroke-width": 1.75 } }); });
  }

  /* ---------- tabelas ---------- */
  const NUM = /^[\s(+\-−–]*(R\$\s*)?[\d.,]+\s*(%|mi|mil|pp|du|d|h|dias?)?\s*\)?$/i;
  const valor = t => { const s = t.replace(/R\$|\s|%|mi|pp|du/gi, "").replace(/[−–]/g, "-"); const n = parseFloat(s.replace(/\./g, "").replace(",", ".")); return isFinite(n) ? n : null; };
  const LIMITE = 10;
  function tabela(t) {
    if (t.dataset.ui || t.closest(".relatorio, #relBox, [data-sem-ui]")) return; t.dataset.ui = "1";
    const ths = $$("thead th", t), corpo = t.tBodies[0]; if (!corpo) return;
    const linhas = [...corpo.rows];
    // colunas numéricas: maioria das células não vazias parece número
    ths.forEach((th, i) => {
      let n = 0, tot = 0; linhas.forEach(r => { const c = r.cells[i]; if (!c) return; const tx = c.textContent.trim(); if (!tx || tx === "–" || tx === "—") return; tot++; if (NUM.test(tx)) n++; });
      if (tot && n / tot >= .8) { th.classList.add("num"); linhas.forEach(r => r.cells[i] && r.cells[i].classList.add("num")); }
      if (th.textContent.trim() && linhas.length > 1 && !linhas.some(r => r.cells.length !== ths.length)) {
        th.dataset.sort = "1"; th.tabIndex = 0; th.title = "Ordenar";
        const ordenar = () => {
          const asc = th.getAttribute("aria-sort") !== "ascending"; ths.forEach(x => x.removeAttribute("aria-sort")); th.setAttribute("aria-sort", asc ? "ascending" : "descending");
          const num = th.classList.contains("num"), rs = [...corpo.rows];
          rs.sort((a, b) => { const x = a.cells[i].textContent.trim(), y = b.cells[i].textContent.trim();
            const r = num ? ((valor(x) ?? -Infinity) - (valor(y) ?? -Infinity)) : x.localeCompare(y, "pt-BR", { numeric: true }); return asc ? r : -r; });
          rs.forEach(r => corpo.appendChild(r)); paginar(t, t._mostrar || LIMITE);
        };
        th.addEventListener("click", ordenar); th.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ordenar(); } });
      }
    });
    if (linhas.length > LIMITE + 2) paginar(t, LIMITE);
  }
  function paginar(t, mostrar) {
    const rs = [...t.tBodies[0].rows], tot = rs.length; if (tot <= LIMITE + 2) return; t._mostrar = mostrar;
    rs.forEach((r, i) => r.classList.toggle("ui-oculta", i >= mostrar));
    let rod = t.nextElementSibling && t.nextElementSibling.classList.contains("tabela-rodape") ? t.nextElementSibling : null;
    if (!rod) { rod = document.createElement("div"); rod.className = "tabela-rodape"; t.after(rod); }
    const vis = Math.min(mostrar, tot);
    rod.innerHTML = `<span class="tab-num">1–${vis} de ${tot}</span>` + (vis < tot
      ? `<button type="button" class="btn btn-ghost btn-xs" data-mais>Ver mais ${Math.min(LIMITE, tot - vis)}</button><button type="button" class="btn btn-ghost btn-xs" data-todas style="margin-left:0">Ver todas</button>`
      : `<button type="button" class="btn btn-ghost btn-xs" data-menos>Mostrar menos</button>`);
    const b = rod.querySelector("[data-mais]"), a = rod.querySelector("[data-todas]"), m = rod.querySelector("[data-menos]");
    if (b) b.onclick = () => paginar(t, mostrar + LIMITE); if (a) a.onclick = () => paginar(t, tot); if (m) m.onclick = () => paginar(t, LIMITE);
  }

  /* ---------- "Fonte: ..." vira dica no cabeçalho ---------- */
  function fontes(raiz) {
    $$("p.section-sub, p.fonte-ui, small", raiz).forEach(p => {
      if (p.dataset.ui || p.closest(".tabela-rodape, #copPainel, .relatorio")) return; const tx = p.textContent.trim();
      if (!/^Fonte:/i.test(tx)) return; p.dataset.ui = "1";
      const card = p.closest(".card"), cab = card && card.querySelector(".card-header");
      if (cab) {
        let d = cab.querySelector(".dica-fonte"); if (!d) { d = document.createElement("button"); d.type = "button"; d.className = "dica dica-fonte"; d.setAttribute("aria-label", "Fonte dos números"); d.innerHTML = '<i data-lucide="info"></i>'; (cab.querySelector("h3") || cab).after(d); }
        d.dataset.tip = tx; p.hidden = true;
      } else { p.innerHTML = `<button type="button" class="dica" data-tip="${tx.replace(/"/g, "&quot;")}" aria-label="Fonte dos números"><i data-lucide="info"></i></button> <span>Fonte</span>`; p.style.display = "inline-flex"; p.style.alignItems = "center"; p.style.gap = "4px"; }
    });
  }

  function varrer(raiz) { $$(".data-table", raiz).forEach(tabela); fontes(raiz); icones(); }

  /* ---------- barra superior ---------- */
  function atalhosData() {
    const dt = $("#dt"); if (!dt) return;
    const marca = () => { $$("[data-dt]").forEach(b => b.classList.toggle("on", b.dataset.dt === dt.value)); const s = $("#subDash"); if (s && dt.value) s.textContent = "Dados até " + dt.value.split("-").reverse().join("/"); };
    dt.addEventListener("change", marca); $$("[data-dt]").forEach(b => b.addEventListener("click", () => setTimeout(marca, 0))); setTimeout(marca, 300);
  }
  function modoDiretoria() {
    const ref = $("#themeToggle"); if (!ref || $("#dirBtn")) return;
    const b = document.createElement("button"); b.className = "navbar-btn"; b.id = "dirBtn"; b.type = "button";
    b.title = "Resumo para a diretoria (frases simples no topo de cada tela)"; b.setAttribute("aria-label", "Resumo para a diretoria"); b.innerHTML = '<i data-lucide="briefcase-business"></i>';
    ref.before(b);
    const aplica = on => { document.body.classList.toggle("modo-diretoria", on); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); };
    aplica(guarda("lume-diretoria") === "1");
    b.onclick = () => { const on = !document.body.classList.contains("modo-diretoria"); guarda("lume-diretoria", on ? "1" : "0"); aplica(on); };
  }
  function tema() { // ícone de lua no claro, sol no escuro
    const st = document.createElement("style");
    st.textContent = 'html[data-theme="dark"] .tema-lua, html:not([data-theme="dark"]) .tema-sol{display:none} .tema-lua, .tema-sol{display:inline-flex}';
    document.head.appendChild(st);
  }

  /* ---------- 3D: painel de áreas recolhível ---------- */
  function painel3D() {
    const b = $("#m3Painel"), w = $("#section-m3d .m3-wrap"); if (!b || !w) return;
    const aplica = on => { w.classList.toggle("lista-fechada", !on); b.setAttribute("aria-pressed", on ? "true" : "false"); };
    aplica(guarda("lume-m3-lista") !== "0");
    b.onclick = () => { const on = w.classList.contains("lista-fechada"); guarda("lume-m3-lista", on ? "1" : "0"); aplica(on); };
  }

  function iniciar() {
    tema(); modoDiretoria(); atalhosData(); painel3D(); varrer(document);
    let pendente = false; // uma varredura por quadro, não importa quantas mudanças
    new MutationObserver(ms => {
      if (pendente || !ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1))) return;
      pendente = true; requestAnimationFrame(() => { pendente = false; varrer(document.body); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();

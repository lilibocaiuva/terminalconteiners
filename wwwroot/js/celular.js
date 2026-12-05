/* Celular (05/12/2026). Chave: RECURSOS.celular em config.js. O visual fica em lume-celular.css (só vale até 720 px de largura).
 * - Liga os ajustes de celular (classe "cel" no <html>).
 * - Tabelas curtas (até 3 colunas, como Alertas) viram cartões; as largas rolam para o lado dentro do cartão.
 * - Em tela de toque, "Passe o mouse" vira "Toque".
 * - Aviso, uma vez por aparelho: o sistema foi feito para computador; no celular dá para consultar o resumo.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.celular) || typeof document === "undefined") return;
  document.documentElement.classList.add("cel");
  const pequeno = () => root.matchMedia("(max-width: 720px)").matches;
  const toque = () => root.matchMedia("(hover: none)").matches;

  function arrumar() {
    if (!pequeno()) return;
    document.querySelectorAll("table.data-table:not([data-cel])").forEach(t => {
      t.dataset.cel = "1";
      const cols = t.querySelectorAll("thead th").length || (t.rows[0] ? t.rows[0].cells.length : 0);
      if (cols && cols <= 3) t.classList.add("cel-pilha");
      else if (t.parentElement && getComputedStyle(t.parentElement).overflowX === "visible") t.parentElement.classList.add("cel-rola");
    });
    if (toque()) document.querySelectorAll(".ivf-d, .section-sub, .lc-desc").forEach(e => {
      if (e.children.length === 0 && /Passe o mouse/.test(e.textContent)) e.textContent = e.textContent.replace("Passe o mouse", "Toque");
    });
  }

  const LS = "lume_aviso_pc_v1";
  function aviso() {
    if (!pequeno()) return;
    try { if (localStorage.getItem(LS)) return; } catch (e) { /* sem storage: mostra mesmo assim */ }
    const el = document.createElement("div"); el.id = "celAviso"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "caTit");
    el.innerHTML = `<div class="ca-card"><div class="ca-ico">💻</div><h2 id="caTit">Feito para computador</h2>
      <p>Os gráficos, o cronograma e a obra em 3D foram pensados para tela grande. No celular dá para consultar o resumo e conversar com o Copiloto.</p>
      <div class="ca-bts"><button class="btn btn-primary" type="button" data-ca="ok">Continuar no celular</button><button class="btn btn-ghost" type="button" data-ca="link">Copiar o link para abrir no computador</button></div></div>`;
    document.body.appendChild(el);
    const fechar = () => { try { localStorage.setItem(LS, "1"); } catch (e) { /* ok */ } el.remove(); };
    el.querySelector('[data-ca="ok"]').onclick = fechar;
    el.querySelector('[data-ca="link"]').onclick = async e => {
      const url = location.origin + "/";
      try { await navigator.clipboard.writeText(url); e.target.textContent = "Link copiado ✓"; } catch (x) { e.target.textContent = url; }
      setTimeout(fechar, 1200);
    };
  }

  let t = null;
  document.addEventListener("DOMContentLoaded", () => {
    arrumar(); setTimeout(aviso, 600);
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(arrumar, 150); }).observe(document.body, { childList: true, subtree: true });
  });
})(window);

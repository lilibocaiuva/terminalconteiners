/* Onda 3, item 3 (26/11/2026): sino 🔔 no topo com o boletim diário automático. Chave: RECURSOS.sino (config.js).
 * Lê pcp.boletim_diario (gravada pela Edge Function boletim-diario, todo dia útil às 7h de Brasília). Mostra o de hoje e o histórico.
 * O número vermelho no sino = pontos que pedem atenção no boletim mais recente.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.sino)) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  let lista = [], aberto = false, sel = 0;

  function pontos(b) {
    const r = b.resumo || {}; return (r.pedidos_vencidos || []).length + (r.ppc && r.ppc.ppc < r.ppc.meta ? 1 : 0) + ((r.efetivo || {}).dias_acima || []).length
      + (r.preventiva_vencida || []).length + (r.controles || []).filter(c => !c.ok).length;
  }
  function montar() {
    const tema = $("#themeToggle"); if (!tema || $("#sinoBtn")) return;
    const b = document.createElement("button"); b.className = "navbar-btn"; b.id = "sinoBtn"; b.title = "Boletim diário automático"; b.style.position = "relative";
    b.setAttribute("aria-label", "Boletim diário"); b.innerHTML = `<i data-lucide="bell"></i><span id="sinoN" style="display:none;position:absolute;top:2px;right:2px;background:#ef4444;color:#fff;border-radius:999px;font-size:10px;font-weight:700;padding:1px 5px"></span>`;
    tema.parentNode.insertBefore(b, tema);
    const p = document.createElement("div"); p.id = "sinoPainel";
    p.style.cssText = "display:none;position:fixed;top:64px;right:16px;width:min(440px,calc(100vw - 32px));max-height:75vh;overflow:auto;z-index:9998;background:var(--bg-card,#111827);color:var(--text-primary,#e5e7eb);border:1px solid var(--border-color,#334155);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.4);padding:14px";
    document.body.appendChild(p);
    b.onclick = () => { aberto = !aberto; p.style.display = aberto ? "" : "none"; if (aberto) desenhar(); };
    document.addEventListener("click", e => { if (aberto && !p.contains(e.target) && !b.contains(e.target)) { aberto = false; p.style.display = "none"; } });
    carregar();
  }
  async function carregar() {
    if (!root.Store || !root.Store.client) return;
    const { data, error } = await root.Store.client.from("boletim_diario").select("data,dados_ate,gerado_em,texto,resumo").order("data", { ascending: false }).limit(30);
    if (error) return;
    lista = data || []; sel = 0;
    const n = lista[0] ? pontos(lista[0]) : 0, el = $("#sinoN"); if (el) { el.textContent = n; el.style.display = n ? "" : "none"; }
    if (aberto) desenhar();
  }
  function desenhar() {
    const p = $("#sinoPainel"); if (!p) return;
    if (!root.Store || !root.Store.client) { p.innerHTML = "<b>Boletim diário</b><p class='section-sub'>O boletim automático fica no banco na nuvem; no modo demonstração ele não existe.</p>"; return; }
    const b = lista[sel], hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Boletim diário</b>
        <button class="btn btn-ghost btn-xs" id="sinoGerar" title="Gera o boletim de hoje agora (normalmente sai sozinho às 7h, dias úteis)">↻ Gerar agora</button></div>` +
      (b ? `<p class="section-sub" style="margin:6px 0">${b.data === hoje ? "Hoje" : dbr(b.data)} · gerado às ${new Date(b.gerado_em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
        <div style="display:flex;flex-direction:column;gap:6px">${b.texto.split("\n").map((l, i) => `<div style="padding:7px 10px;border-radius:10px;background:${i === 1 ? (/⚠️/.test(l) ? "rgba(245,158,11,.18)" : "rgba(34,197,94,.15)") : "rgba(133,153,181,.10)"};${i === 1 ? "font-weight:700" : ""}">${esc(l)}</div>`).join("")}</div>`
        : `<p class="section-sub">Ainda não há boletim. Ele sai sozinho todo dia útil às 7h, ou clique em "Gerar agora".</p>`) +
      (lista.length > 1 ? `<p style="margin:12px 0 4px"><b>Histórico</b></p><div style="display:flex;flex-wrap:wrap;gap:6px">${lista.map((x, i) => `<button class="btn btn-xs ${i === sel ? "btn-primary" : "btn-ghost"}" data-sino="${i}">${dbr(x.data).slice(0, 5)}${pontos(x) ? " · " + pontos(x) + " alerta(s)" : ""}</button>`).join("")}</div>` : "") +
      `<p class="section-sub" style="margin-top:10px">Fonte: tabela pcp.boletim_diario, montada pela função boletim-diario com o mesmo calc.js do site.</p>`;
    p.querySelectorAll("[data-sino]").forEach(x => x.onclick = e => { e.stopPropagation(); sel = +x.dataset.sino; desenhar(); });
    $("#sinoGerar").onclick = async e => {
      e.stopPropagation(); const bt = e.target; bt.disabled = true; bt.textContent = "Gerando…";
      try { const { error } = await root.Store.client.functions.invoke("boletim-diario", { body: { origem: "site" } }); if (error) throw error; await carregar(); }
      catch (x) { bt.textContent = "Falhou, tente de novo"; } finally { bt.disabled = false; if (bt.textContent === "Gerando…") bt.textContent = "↻ Gerar agora"; }
    };
  }
  document.addEventListener("DOMContentLoaded", () => setTimeout(montar, 300));
  root.SINO = { carregar };
})(window);

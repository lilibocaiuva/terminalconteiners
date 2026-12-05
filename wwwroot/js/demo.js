/* Modo demonstração para visitantes públicos (05/12/2026). Chave: CFG.MODO_DEMO em config.js (true = ligado, o padrão em produção).
 * - As telas de lançamento continuam funcionando, mas o que o visitante lança fica SÓ nesta aba do navegador (sessionStorage):
 *   aparece nos gráficos e nas tabelas como os demais lançamentos e some ao fechar a aba. Nada é gravado no banco.
 * - Não pede "Seu nome": o lançamento sai como "visitante (demonstração)".
 * - Só dá para remover o que foi lançado nesta visita; a base real não é tocada.
 * - Histórico (auditoria) e as demais telas continuam lendo os dados reais do banco, só leitura.
 * - Ler boletim por foto e "Gerar agora" do sino ficam desligados (usam IA ou gravam no servidor).
 * - Não altera o store.js nem o offline.js: embrulha Store.adicionar, adicionarAssistido, remover e carregar por fora.
 */
(function (root) {
  "use strict";
  const C = root.CFG || {};
  if (C.MODO_DEMO === false) return;
  const S = root.Store; if (!S) return;
  root.MODO_DEMO = true;
  if (root.RECURSOS) root.RECURSOS.fotoBoletim = false; // a leitura por foto chama a IA e grava no banco

  const SS = "lume_demo_v1", POR = "visitante (demonstração)";
  const ler = () => { try { return JSON.parse(sessionStorage.getItem(SS)) || {}; } catch (e) { return {}; } };
  let mem = ler();
  const salvar = () => { try { sessionStorage.setItem(SS, JSON.stringify(mem)); } catch (e) { /* segue só na memória */ } };
  const limpar = d => { const c = {}; Object.keys(d).filter(k => !k.startsWith("_")).forEach(k => { c[k] = d[k] == null ? "" : String(d[k]); }); return c; };
  const orig = { carregar: S.carregar };
  let base = {}; // hashes da base real, por tabela (para não "lançar" o que já existe)

  S.carregar = async function (progresso) {
    const T = await orig.carregar(progresso);
    Object.keys(T).forEach(t => { base[t] = new Set(T[t].filter(r => !r._demo).map(r => S.hashRow(limpar(r)))); });
    Object.keys(mem).forEach(t => { (T[t] ||= []).push(...mem[t].map(x => ({ ...x.d, _key: x.h, _manual: true, _by: POR, _origem: "DEMO", _demo: true }))); });
    return T;
  };
  async function guardar(tabela, linhas) {
    const lista = (mem[tabela] ||= []), vistos = new Set([...(base[tabela] || []), ...lista.map(x => x.h)]); let novos = 0;
    linhas.forEach(d => { const c = limpar(d), h = S.hashRow(c); if (!vistos.has(h)) { vistos.add(h); lista.push({ d: c, h }); novos++; } });
    salvar(); avisar();
    return { inseridas: novos, duplicadas: linhas.length - novos, demo: true };
  }
  S.adicionar = (tabela, linhas) => guardar(tabela, linhas);
  S.adicionarAssistido = (tabela, linhas) => guardar(tabela, linhas);
  S.remover = async function (tabela, linha) {
    if (!linha || !linha._demo) throw new Error("Modo demonstração: só dá para remover o que você lançou nesta visita.");
    mem[tabela] = (mem[tabela] || []).filter(x => x.h !== linha._key); salvar(); avisar();
  };
  root.DEMO = { limpar: () => { mem = {}; salvar(); avisar(); if (root.APP) root.APP.recarregar(true); }, get linhas() { return Object.values(mem).reduce((s, l) => s + l.length, 0); } };

  /* ---------- faixa discreta ---------- */
  function avisar() {
    let el = document.getElementById("demoFaixa"); if (!document.body) return;
    if (!el) {
      el = document.createElement("div"); el.id = "demoFaixa"; el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:9998;max-width:calc(100vw - 160px);background:rgba(15,23,42,.88);color:#f1f5f9;border:1px solid rgba(148,163,184,.35);padding:6px 12px;border-radius:999px;font-size:12px;line-height:1.4;box-shadow:0 4px 14px rgba(0,0,0,.25);backdrop-filter:blur(6px)";
      document.body.appendChild(el);
    }
    const n = root.DEMO.linhas;
    el.innerHTML = "<span class=\"df-l\">Modo demonstração: os lançamentos não são salvos.</span><span class=\"df-c\" style=\"display:none\">Demonstração: nada é salvo</span>" + (n ? ` <span style="opacity:.75">(${n} nesta visita · <a href="#" id="demoLimpar" style="color:inherit">limpar</a>)</span>` : "");
    const a = document.getElementById("demoLimpar"); if (a) a.onclick = e => { e.preventDefault(); root.DEMO.limpar(); };
  }
  function semGravarNoServidor() { // sino: "Gerar agora" chama a função que grava o boletim no banco
    const b = document.getElementById("sinoGerar"); if (b && !b.dataset.demo) { b.dataset.demo = "1"; b.disabled = true; b.title = "Desligado no modo demonstração"; b.style.display = "none"; }
  }
  document.addEventListener("DOMContentLoaded", () => {
    avisar();
    new MutationObserver(semGravarNoServidor).observe(document.body, { childList: true, subtree: true });
    // a escolha de "Seu nome" não é necessária no modo demonstração
    const ns = document.getElementById("nomeSel"); if (ns) ns.title = "No modo demonstração não precisa escolher: os lançamentos saem como visitante e não são salvos.";
    const lb = document.querySelector('label[for="nomeSel"] small'); if (lb) lb.textContent = "(opcional na demonstração)";
  });
})(window);

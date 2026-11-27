/* Onda 3, item 2 (26/11/2026): PWA do canteiro. Chave: RECURSOS.pwa (config.js).
 * - Instala no celular (manifest.json + sw.js) e abre sem internet com a última base vista.
 * - Lançamento feito sem internet vai para uma fila no aparelho (IndexedDB), com o aviso "pendente de envio (n)",
 *   e sobe sozinho quando a internet volta. O hash de cada linha (o mesmo do lançamento normal) impede duplicar.
 * - Não altera o store.js: embrulha Store.adicionar, Store.adicionarAssistido e Store.carregar por fora.
 * - Chave desligada: nada disso roda e qualquer service worker antigo é removido.
 */
(function (root) {
  "use strict";
  const ligado = !!(root.RECURSOS && root.RECURSOS.pwa);
  if (!ligado) {
    if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
    return;
  }
  const S = root.Store; if (!S) return;

  // manifest e cor do tema (só com a chave ligada)
  const link = document.createElement("link"); link.rel = "manifest"; link.href = "manifest.json"; document.head.appendChild(link);
  const meta = document.createElement("meta"); meta.name = "theme-color"; meta.content = "#f59e0b"; document.head.appendChild(meta);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});

  /* ---------- IndexedDB: fila de envio e última base vista ---------- */
  const abrir = () => new Promise((ok, erro) => {
    const r = indexedDB.open("lume-pcp", 1);
    r.onupgradeneeded = () => { const db = r.result; db.createObjectStore("fila", { keyPath: "id", autoIncrement: true }); db.createObjectStore("base"); };
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
  async function op(loja, modo, fn) {
    const db = await abrir();
    return new Promise((ok, erro) => { const tx = db.transaction(loja, modo), st = tx.objectStore(loja), req = fn(st); tx.oncomplete = () => ok(req && req.result); tx.onerror = () => erro(tx.error); });
  }
  const filaTodos = () => op("fila", "readonly", st => st.getAll());
  const filaPor = item => op("fila", "readwrite", st => st.add(item));
  const filaTirar = id => op("fila", "readwrite", st => st.delete(id));

  const semRede = e => !navigator.onLine || /Failed to fetch|NetworkError|Load failed|network|fetch/i.test(String(e && e.message || e));

  /* ---------- aviso "pendente de envio (n)" ---------- */
  function aviso(n) {
    let el = document.getElementById("filaAviso");
    if (!el) {
      el = document.createElement("div"); el.id = "filaAviso";
      el.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:10px;z-index:9999;background:#f59e0b;color:#111;font-weight:700;padding:8px 14px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.3);font-size:13px;cursor:pointer";
      el.title = "Lançamentos guardados neste aparelho. Sobem sozinhos quando a internet voltar (clique para tentar agora).";
      el.onclick = () => enviar(); document.body.appendChild(el);
    }
    el.textContent = `📶 ${navigator.onLine ? "enviando…" : "sem internet"} · pendente de envio (${n})`;
    el.style.display = n ? "" : "none";
  }
  const atualizarAviso = async () => { try { aviso((await filaTodos()).length); } catch (e) { /* sem IndexedDB */ } };

  /* ---------- embrulhos do Store ---------- */
  let ultimaBase = null;
  const orig = { adicionar: S.adicionar, adicionarAssistido: S.adicionarAssistido, carregar: S.carregar };

  async function guardarNaFila(tabela, linhas, origem, assistido) {
    const limpas = linhas.map(d => { const c = {}; Object.keys(d).filter(k => !k.startsWith("_")).forEach(k => { c[k] = d[k]; }); return c; });
    await filaPor({ tabela, linhas: limpas, origem, assistido: !!assistido, nome: S.nome, quando: new Date().toISOString() });
    // aparece na tela na hora (com a base guardada), marcado como pendente
    if (ultimaBase) (ultimaBase[tabela] ||= []).push(...limpas.map(c => ({ ...c, _manual: true, _by: S.nome, _pendente: true, _key: "pend-" + S.hashRow(c) })));
    await atualizarAviso();
    return { inseridas: limpas.length, duplicadas: 0, pendente: true };
  }
  S.adicionar = async function (tabela, linhas, origem) {
    if (origem === "importacao" || !S.configurado) return orig.adicionar(tabela, linhas, origem);
    if (!S.nome) return orig.adicionar(tabela, linhas, origem); // mesma mensagem de "Seu nome" do original
    if (!navigator.onLine) return guardarNaFila(tabela, linhas, origem, false);
    try { return await orig.adicionar(tabela, linhas, origem); } catch (e) { if (semRede(e)) return guardarNaFila(tabela, linhas, origem, false); throw e; }
  };
  if (orig.adicionarAssistido) S.adicionarAssistido = async function (tabela, linhas) {
    if (!S.configurado || !S.nome) return orig.adicionarAssistido(tabela, linhas);
    if (!navigator.onLine) return guardarNaFila(tabela, linhas, "manual", true);
    try { return await orig.adicionarAssistido(tabela, linhas); } catch (e) { if (semRede(e)) return guardarNaFila(tabela, linhas, "manual", true); throw e; }
  };
  S.carregar = async function (progresso) {
    if (!S.configurado) return orig.carregar(progresso);
    try {
      if (!navigator.onLine) throw new Error("offline");
      const T = await orig.carregar(progresso); ultimaBase = T;
      op("base", "readwrite", st => st.put(T, "T")).catch(() => {}); // cópia para abrir sem internet
      return T;
    } catch (e) {
      if (!semRede(e) && e.message !== "offline") throw e;
      if (!ultimaBase) ultimaBase = await op("base", "readonly", st => st.get("T")).catch(() => null);
      if (!ultimaBase) throw new Error("sem internet e sem cópia guardada neste aparelho (abra o site uma vez com internet)");
      // junta o que está na fila, para a pessoa ver o que lançou
      const fila = await filaTodos().catch(() => []);
      fila.forEach(f => { const t = (ultimaBase[f.tabela] ||= []); f.linhas.forEach(c => { const k = "pend-" + S.hashRow(c); if (!t.some(r => r._key === k)) t.push({ ...c, _manual: true, _by: f.nome, _pendente: true, _key: k }); }); });
      return ultimaBase;
    }
  };

  /* ---------- envio da fila quando a internet volta ---------- */
  let enviando = false;
  async function enviar() {
    if (enviando || !navigator.onLine) return; enviando = true;
    let enviados = 0;
    try {
      const fila = await filaTodos(); if (!fila.length) return;
      aviso(fila.length);
      const nomeAtual = S.nome;
      for (const f of fila) {
        try {
          if (f.nome && f.nome !== S.nome) S.nome = f.nome; // grava com o nome de quem lançou no canteiro
          const r = f.assistido ? await orig.adicionarAssistido(f.tabela, f.linhas) : await orig.adicionar(f.tabela, f.linhas, f.origem);
          await filaTirar(f.id); enviados += r.inseridas;
        } catch (e) { if (semRede(e)) break; console.warn("fila: item recusado pelo banco", f, e); await filaTirar(f.id); }
      }
      if (nomeAtual !== S.nome) S.nome = nomeAtual;
      if (root.APP) { root.APP.toast(`Internet de volta: ${enviados} linha(s) pendente(s) enviada(s) ao banco.`, "success"); await root.APP.recarregar(true); }
    } finally { enviando = false; atualizarAviso(); }
  }
  root.addEventListener("online", () => { atualizarAviso(); enviar(); });
  root.addEventListener("offline", atualizarAviso);
  document.addEventListener("DOMContentLoaded", () => { atualizarAviso(); setTimeout(enviar, 4000); });
  root.OFFLINE = { enviar, filaTodos, atualizarAviso };
})(window);

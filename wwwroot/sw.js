/* Service worker do PWA (onda 3, item 2, 26/11/2026). Só é registrado se RECURSOS.pwa = true (js/offline.js).
 * Guarda os arquivos do site e as bibliotecas da CDN para o site abrir sem internet no canteiro.
 * Estratégia: busca na rede primeiro e guarda a cópia; sem rede, usa a cópia guardada. O banco (Supabase) NUNCA passa pelo cache:
 * lançamento feito sem internet vai para a fila "pendente de envio" (IndexedDB, js/offline.js).
 */
const CACHE = "lume-pcp-v20";
const ARQUIVOS = [
  "./", "./index.html", "./style.css", "./lume-ds.css", "./lume-ceramica.css", "./lume-celular.css", "./js/celular.js", "./js/visual-ceramica.js", "./js/ui.js", "./config.js", "./env.js", "./manifest.json", "./marca/lume.svg", "./marca/lume-192.png", "./marca/lume-512.png",
  "./js/csv.js", "./js/calc.js", "./js/store.js", "./js/forms.js", "./js/semana.js", "./js/copiloto.js", "./js/copiloto-exemplos.js", "./js/demo.js", "./js/modelo3d.js", "./js/modelo3d-visual.js", "./js/interativo.js", "./js/cenarios-simples.js", "./js/risco.js", "./js/gantt.js", "./js/restricoes-quadro.js", "./js/relatorio-semanal.js", "./js/sugestoes.js", "./js/leigo.js",
  "./js/cenarios.js", "./js/relatorio.js", "./js/historico.js", "./js/foto.js", "./js/offline.js", "./js/sino.js", "./js/apresentacao.js", "./js/entrada.js", "./login.html", "./js/app.js",
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js",
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  "https://cdn.jsdelivr.net/npm/lucide@0.460.0/dist/umd/lucide.min.js",
];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener("install", e => {
  // um arquivo que falhe não impede a instalação (cada um é guardado separado)
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARQUIVOS.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("lume-pcp-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;                                   // gravações vão direto ao banco
  if (u.origin !== self.location.origin && !CDN.test(r.url)) return; // Supabase e outras APIs: sem cache
  e.respondWith(fetch(r).then(resp => {
    if (resp && (resp.ok || resp.type === "opaque")) { const copia = resp.clone(); caches.open(CACHE).then(c => c.put(r, copia)); }
    return resp;
  }).catch(() => caches.match(r, { ignoreSearch: u.origin === self.location.origin }).then(m => m || (r.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});

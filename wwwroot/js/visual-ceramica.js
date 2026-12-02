/* Visual do projeto Cerâmica em todas as telas (02/12/2026). Chave RECURSOS.visualCeramica em config.js.
 * Carrega logo depois do config.js para a página não piscar: liga a classe "cer" no <html> e a fonte IBM Plex.
 * As regras ficam em lume-ceramica.css e só valem com a classe; com a chave desligada, o visual anterior volta inteiro.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.visualCeramica)) return;
  document.documentElement.classList.add("cer");
  const l = document.createElement("link"); l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap"; document.head.appendChild(l);
  // o app.js repõe a fonte Inter a cada gráfico (temaGraficos); aqui a fonte dos gráficos fica fixa em IBM Plex
  if (root.Chart) try {
    Object.defineProperty(root.Chart.defaults.font, "family", { configurable: true, enumerable: true, get: () => "'IBM Plex Sans', system-ui, sans-serif", set: () => {} });
  } catch (e) { /* fica a fonte anterior */ }
})(window);

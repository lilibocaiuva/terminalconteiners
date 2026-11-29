/* Tela de entrada (29/11/2026). Chave: RECURSOS.telaLogin (config.js).
 * Sem usuário escolhido e sem "Entrar só para consultar", o site abre a tela login.html (entrada por nome de usuário).
 * Chave desligada: o site abre direto, como antes.
 */
(function (root) {
  "use strict";
  if (!(root.RECURSOS && root.RECURSOS.telaLogin)) return;
  let nome = "", visitante = false;
  try { nome = localStorage.getItem("pcp_tbn_nome_v1") || ""; visitante = sessionStorage.getItem("lume_visitante") === "1"; } catch (e) { return; } // sem storage: não bloqueia
  if (!nome && !visitante) root.location.replace("login.html");
})(window);

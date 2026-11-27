/* "Em resumo": leitura para quem não é da área, no topo de cada tela (26/11/2026).
 * Blocos de semáforo com uma frase simples cada; os números técnicos da Lígia continuam logo abaixo, sem mudança.
 * Usa os mesmos cálculos (R) que as telas; não grava nada. Chamado no fim de desenharTudo() (app.js).
 * Cores: verde = bem · azul = no ritmo/informação · amarelo = atenção · vermelho = problema.
 */
(function (root) {
  "use strict";
  const COR = { verde: "#16a34a", azul: "#3b82f6", amarelo: "#f59e0b", vermelho: "#dc2626" };
  const ICONE = { verde: "circle-check", azul: "info", amarelo: "triangle-alert", vermelho: "octagon-alert" }; // ícones Lucide
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = v => (isFinite(v) ? Math.round(100 * v) + "%" : "–");
  const mil = v => (isFinite(v) ? "R$ " + (Math.abs(v) >= 1e6 ? (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " milhões" : Math.round(v / 1e3).toLocaleString("pt-BR") + " mil") : "–");
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");

  function estilos() {
    if (document.getElementById("leigoCss")) return;
    const s = document.createElement("style"); s.id = "leigoCss";
    s.textContent = `.leigo{margin:0 0 16px}.leigo h3{margin:0 0 8px;font-size:1rem;opacity:.85}
      .leigo-grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
      .leigo-bloco{border-radius:12px;padding:12px 14px;background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.25);border-left:6px solid}
      .leigo-bloco .tit{font-size:.8rem;text-transform:uppercase;letter-spacing:.04em;opacity:.8}
      .leigo-bloco .val{font-size:1.5rem;font-weight:800;margin:2px 0}
      .leigo-bloco .txt{font-size:.95rem;line-height:1.4}`;
    document.head.appendChild(s);
  }
  const bloco = (cor, titulo, valor, frase) => `<div class="leigo-bloco tom-${cor}"><div class="tit"><i data-lucide="${ICONE[cor]}"></i> ${esc(titulo)}</div><div class="val">${esc(valor)}</div><div class="txt">${frase}</div></div>`;
  function por(secao, blocos) {
    const sec = document.getElementById("section-" + secao); if (!sec) return;
    let box = sec.querySelector(".leigo");
    if (!box) { box = document.createElement("div"); box.className = "leigo"; const cab = sec.querySelector(".section-header"); cab ? cab.after(box) : sec.prepend(box); }
    box.innerHTML = `<h3>Resumo para a diretoria</h3><div class="leigo-grade">${blocos.join("")}</div>`;
  }

  function desenhar({ R, D, M }) {
    if (!R || !R.E) return; estilos();
    const E = R.E, PV = R.PV, Q = R.PPC, CO = R.CO, EF = R.EF, QU = R.QU, RUP = R.RUP;
    const ritmo = E.idp, custo = E.idc;
    // M3 (J28): as duas datas — sem nivelar e com o canteiro limitado a 185 pessoas
    const PN = M && root.PCP.previsaoNivelada ? root.PCP.previsaoNivelada(M, D, { limite: 185, base: PV }) : null;
    const ref = PN && PN.fim > PV.fim ? PN : PV;
    const blocoPrazo = bloco(ref.atrasoContrato > 0 ? "vermelho" : "verde", "Prazo", dbr(ref.dataFim),
      (ref.atrasoContrato > 0 ? `Entrega prevista <b>${ref.atrasoContrato} dias úteis depois</b> do contrato (${dbr(M ? root.PCP.ymd(M.P.data_contratual_entrega) : "")}). Multa estimada: <b>${mil(ref.multa)}</b>.` : "Entrega prevista dentro do prazo do contrato.") +
      (PN ? `<br><small>Sem nivelar: <b>${dbr(PV.dataFim)}</b> · nivelado a 185 pessoas: <b>${dbr(PN.dataFim)}</b>${PN.fim > PV.fim ? ` (+${PN.fim - PV.fim} dias úteis)` : " (o limite não atrasa)"}.</small>` : ""));
    const blocoRitmo = bloco(ritmo >= 0.95 ? "verde" : ritmo >= 0.8 ? "amarelo" : "vermelho", "Ritmo da obra", pct(E.avancoReal) + " pronta",
      `Deveria estar em <b>${pct(E.avancoPlan)}</b>. A obra anda a <b>${pct(ritmo)}</b> da velocidade planejada.`);
    const blocoCusto = bloco(custo >= 0.98 ? "verde" : custo >= 0.9 ? "amarelo" : "vermelho", "Custo", isFinite(custo) ? `R$ ${custo.toFixed(2).replace(".", ",")} por R$ 1` : "–",
      `Cada R$ 1,00 gasto rende <b>R$ ${isFinite(custo) ? custo.toFixed(2).replace(".", ",") : "–"}</b> de obra. No ritmo atual, a obra vai custar <b>${mil(E.eac - E.bac)} a mais</b> que o orçado.`);
    const blocoPPC = bloco(Q.ppcAcum >= Q.meta ? "verde" : Q.ppcAcum >= Q.meta - 0.1 ? "amarelo" : "vermelho", "Promessas da semana", pct(Q.ppcAcum),
      `De cada 100 tarefas prometidas, <b>${Math.round(100 * Q.ppcAcum)}</b> são cumpridas (meta: ${Math.round(100 * Q.meta)}).` + (Q.pareto[0] ? ` Motivo mais comum de falha: <b>${esc(Q.pareto[0].causa.toLowerCase().replace(/_/g, " "))}</b>.` : ""));
    const blocoSup = bloco(CO.otdGeral >= 0.85 ? "verde" : CO.otdGeral >= 0.6 ? "amarelo" : "vermelho", "Entregas de material", pct(CO.otdGeral) + " no prazo",
      `<b>${CO.atrasados.length}</b> pedido(s) atrasado(s) hoje.` + (CO.porForn[0] ? ` Pior fornecedor: <b>${esc(CO.porForn[0].forn)} ${esc(CO.porForn[0].nome || "")}</b> (${pct(CO.porForn[0].otd)} no prazo).` : ""));
    const blocoSeg = bloco(QU.acidentes ? "vermelho" : QU.ocorrencias.length ? "amarelo" : "verde", "Segurança", `${QU.acidentes} acidente(s)`,
      QU.acidentes ? `<b>${QU.diasPerdidos}</b> dia(s) de trabalho perdidos por acidente.` : QU.ocorrencias.length ? `${QU.ocorrencias.length} quase-acidente(s) registrado(s).` : "Nenhuma ocorrência registrada.");
    por("dashboard", [blocoPrazo, blocoRitmo, blocoCusto, blocoPPC, blocoSup, blocoSeg]);

    const pior = RUP.lista[0], melhor = RUP.lista[RUP.lista.length - 1];
    por("avanco", [blocoRitmo,
      pior ? bloco(pior.desvio > 1.15 ? "vermelho" : "amarelo", "Pior produtividade", esc(pior.id), `<b>${esc(pior.nome)}</b> gasta <b>${pct(pior.desvio - 1)} mais horas</b> de trabalho do que o orçado para cada unidade.`) : "",
      melhor ? bloco("verde", "Melhor produtividade", esc(melhor.id), `<b>${esc(melhor.nome)}</b> usa <b>${pct(1 - melhor.desvio)} menos horas</b> que o orçado.`) : ""]);
    por("planejamento", [blocoPPC, bloco(Q.ppcUlt4 >= Q.ppcAcum ? "azul" : "amarelo", "Últimas 4 semanas", pct(Q.ppcUlt4), Q.ppcUlt4 >= Q.ppcAcum ? "Melhorando em relação à média da obra." : "Pior que a média da obra: as semanas recentes fecham menos.")]);
    por("efetivo", [bloco(EF.pico > EF.limite ? "vermelho" : "verde", "Pessoas no canteiro", `${EF.pico} no pico`, `O canteiro comporta <b>${EF.limite}</b> pessoas ao mesmo tempo.` + (EF.acima.length ? ` Passou do limite em ${EF.acima.length} dia(s).` : " Nunca passou do limite.")),
      bloco(EF.absenteismo <= 0.05 ? "verde" : EF.absenteismo <= 0.1 ? "amarelo" : "vermelho", "Faltas", pct(EF.absenteismo), `De cada 100 pessoas escaladas, <b>${Math.round(100 * EF.absenteismo)}</b> faltam.`),
      bloco(EF.pctHE <= 0.05 ? "verde" : "amarelo", "Hora extra", pct(EF.pctHE), `De cada 100 horas trabalhadas, <b>${Math.round(100 * EF.pctHE)}</b> são hora extra.`)]);
    por("suprimentos", [blocoSup, bloco(CO.expressosInuteis.length ? "amarelo" : "verde", "Frete expresso sem necessidade", String(CO.expressosInuteis.length), CO.expressosInuteis.length ? "Pedidos pagos com frete expresso que tinham folga de prazo." : "Nenhum frete expresso desnecessário.")]);
    const ocioso = R.EQ.reduce((s, e) => s + (e.custoOcioso || 0), 0), disp = R.EQ.length ? R.EQ.reduce((s, e) => s + e.disponibilidade, 0) / R.EQ.length : NaN;
    por("equipamentos", [bloco(disp >= 0.9 ? "verde" : disp >= 0.8 ? "amarelo" : "vermelho", "Máquinas disponíveis", pct(disp), `Em média, as máquinas ficam prontas para uso <b>${pct(disp)}</b> do tempo (o resto é conserto ou manutenção).`),
      bloco(ocioso > 50000 ? "vermelho" : ocioso > 10000 ? "amarelo" : "verde", "Aluguel de máquina parada", mil(ocioso), "Valor de diárias pagas por horas em que a máquina estava disponível mas sem trabalho.")]);
    por("qualidade", [bloco(QU.taxa <= 0.05 ? "verde" : QU.taxa <= 0.15 ? "amarelo" : "vermelho", "Serviços reprovados", pct(QU.taxa), `De ${QU.inspecoes} inspeções, <b>${QU.reprovadas}</b> foram reprovadas e precisaram ser refeitas (≈ ${Math.round(QU.hhRetrabalho)} horas de retrabalho).`), blocoSeg]);
  }

  root.LEIGO = { desenhar };
})(window);

/* Tela "Semana de campo" (09 a 13/11/2026): o que já foi digitado dos boletins B1 a B10, por quem, e os controles de 13/11.
 * Arquivo próprio para não mexer nas telas da Lígia. Lê os mesmos dados (T) que o resto do sistema; não grava nada.
 * Os números esperados vêm do dossiê (seção 5) e da soma dos boletins conferida no diário (entrada J3).
 */
(function (root) {
  "use strict";
  const INI = "2026-11-09", FIM = "2026-11-13";
  const CONTROLE_13 = { hh: 42194.4, custo: 10055668.57 }, CONTROLE_06 = { hh: 38667.4, custo: 9107934.43 };
  const num = v => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) ? n : 0; };
  const naSemana = d => d >= INI && d <= FIM;

  // O que entra na semana, por tela de lançamento. "esperado" só onde o número foi conferido (J3); o resto vem do dossiê impresso.
  const TIPOS = [
    { t: "15_rdo_mao_de_obra", nome: "RDO · mão de obra", data: r => r.data, esperado: { linhas: 34, extra: "3.527,0 HH" } },
    { t: "16_rdo_producao", nome: "RDO · produção", data: r => r.data },
    { t: "17_equipamentos_apontamento", nome: "Equipamentos · apontamento", data: r => r.data },
    { t: "19_estoque_movimentos", nome: "Recebimentos e saídas de estoque", data: r => r.data },
    { t: "18_compras_pedidos", nome: "Pedidos de compra", data: r => r.data_pedido },
    { t: "23_inspecoes_qualidade", nome: "Inspeções (FVS)", data: r => r.data },
    { t: "20_custos_apropriados", nome: "Custos apropriados", data: r => r.data, esperado: { extra: "custo direto R$ 947.734,14 + L00362 (INDIRETO)" } },
    { t: "21_plano_semanal", nome: "Fechamento do plano semanal", data: r => (r.data_inicio_semana === INI ? INI : "") },
    { t: "22_restricoes", nome: "Restrições", data: r => r.data_identificacao },
    { t: "24_ocorrencias_seguranca", nome: "Ocorrências de segurança", data: r => r.data }
  ];

  // Boletins B1 a B10: preencher "tabelas" e "linhas" com o dossiê impresso. Enquanto estiver vazio, a tela mostra "conferir no dossiê".
  const BOLETINS = ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "B10"].map(id => ({ id, tabelas: [], linhas: null, descricao: "" }));

  // Cuidados do dossiê que mais dão erro na digitação (diário, J3).
  const CUIDADOS = [
    { txt: "MUN-01, PTA-03 e PTA-04 lançados sem atividade (tab. 17)", ok: T => ["MUN-01", "PTA-03", "PTA-04"].every(id => (T["17_equipamentos_apontamento"] || []).some(r => r._manual && naSemana(r.data) && r.id_equipamento === id && !r.id_atividade)) },
    { txt: "L00362 lançado como INDIRETO (tab. 20)", ok: T => (T["20_custos_apropriados"] || []).some(r => r.id_lancamento === "L00362" && r.categoria === "INDIRETO") },
    { txt: "PK0092 com realizado 80,2 (45,1 + 35,1), não 80,3 (tab. 21)", ok: T => (T["21_plano_semanal"] || []).some(r => r.id_pacote === "PK0092" && Math.abs(num(r.quantidade_realizada) - 80.2) < 1e-6) }
  ];

  function totais(T, ate) {
    const mo = (T["15_rdo_mao_de_obra"] || []).filter(r => r.data && r.data <= ate), cu = (T["20_custos_apropriados"] || []).filter(r => r.data && r.data <= ate && r.categoria !== "INDIRETO");
    return { linhas: mo.length, hh: mo.reduce((s, r) => s + num(r.horas_normais) + num(r.horas_extras), 0), custo: cu.reduce((s, r) => s + num(r.valor_rs), 0) };
  }

  function desenhar(el, T, h) { // h: helpers da interface (esc, tab, chip, br, kpi)
    if (!el) return;
    const { esc, tab, chip, br, kpi } = h, rs = n => "R$ " + br(n, 2);
    const t13 = totais(T, FIM), t06 = totais(T, "2026-11-06");
    const okHH = Math.abs(t13.hh - CONTROLE_13.hh) < 0.05, okCu = Math.abs(t13.custo - CONTROLE_13.custo) < 0.005;
    const linhasTipo = TIPOS.map(x => {
      const rows = (T[x.t] || []).filter(r => r._manual && naSemana(x.data(r) || ""));
      const por = {}; rows.forEach(r => { const n = r._by || "—"; por[n] = (por[n] || 0) + 1; });
      return { x, rows, por };
    });
    const pessoas = {}; linhasTipo.forEach(l => Object.entries(l.por).forEach(([n, q]) => { pessoas[n] = (pessoas[n] || 0) + q; }));
    const nPessoas = Object.keys(pessoas).filter(n => n !== "—").length;
    const hhSemana = (T["15_rdo_mao_de_obra"] || []).filter(r => naSemana(r.data)).reduce((s, r) => s + num(r.horas_normais) + num(r.horas_extras), 0);

    el.innerHTML = `<div class="kpi-grid">` +
      kpi("Homens-hora até 13/11", br(t13.hh, 1), okHH ? "up" : "down", okHH ? "CONFERE com 42.194,4" : `faltam ${br(CONTROLE_13.hh - t13.hh, 1)} HH`) +
      kpi("Custo direto até 13/11", rs(t13.custo), okCu ? "up" : "down", okCu ? "CONFERE com R$ 10.055.668,57" : `faltam ${rs(CONTROLE_13.custo - t13.custo)}`) +
      kpi("Integrantes que lançaram", String(nPessoas), nPessoas >= 3 ? "up" : "down", nPessoas >= 3 ? "mínimo de 3 atingido" : "o enunciado pede pelo menos 3") +
      kpi("HH digitados na semana", br(hhSemana, 1), Math.abs(hhSemana - 3527) < 0.05 ? "up" : "neutral", "esperado 3.527,0 HH (34 linhas)") + `</div>` +
      `<div class="card glass" style="margin-top:16px"><div class="card-header"><h3>Controles do dossiê</h3></div>` +
      tab(["Item", "Sistema", "Esperado", "Situação"], [
        ["Homens-hora até 06/11", br(t06.hh, 1), br(CONTROLE_06.hh, 1), Math.abs(t06.hh - CONTROLE_06.hh) < 0.05 ? chip("CONFERE", "green") : chip("DIFERE", "red")],
        ["Custo direto até 06/11", rs(t06.custo), rs(CONTROLE_06.custo), Math.abs(t06.custo - CONTROLE_06.custo) < 0.005 ? chip("CONFERE", "green") : chip("DIFERE", "red")],
        ["Homens-hora até 13/11", br(t13.hh, 1), br(CONTROLE_13.hh, 1), okHH ? chip("CONFERE", "green") : chip("DIFERE", "red")],
        ["Custo direto até 13/11", rs(t13.custo), rs(CONTROLE_13.custo), okCu ? chip("CONFERE", "green") : chip("DIFERE", "red")]
      ]) + `</div>` +
      `<div class="card glass" style="margin-top:16px"><div class="card-header"><h3>Lançado pela tela, por tipo (09 a 13/11)</h3></div>` +
      tab(["Tela", "Linhas lançadas", "Esperado", "Quem lançou"], linhasTipo.map(l => [esc(l.x.nome), String(l.rows.length),
        l.x.esperado ? esc((l.x.esperado.linhas != null ? l.x.esperado.linhas + " linhas" : "") + (l.x.esperado.linhas != null && l.x.esperado.extra ? " · " : "") + (l.x.esperado.extra || "")) : "<small>conferir no dossiê</small>",
        Object.entries(l.por).map(([n, q]) => chip(`${n} · ${q}`, "blue")).join(" ") || "—"])) + `</div>` +
      `<div class="card glass" style="margin-top:16px"><div class="card-header"><h3>Boletins B1 a B10</h3></div>` +
      tab(["Boletim", "Conteúdo", "Linhas esperadas", "Linhas lançadas"], BOLETINS.map(b => {
        const lanc = b.tabelas.length ? linhasTipo.filter(l => b.tabelas.includes(l.x.t)).reduce((s, l) => s + l.rows.length, 0) : null;
        return [b.id, b.descricao ? esc(b.descricao) : "<small>conferir no dossiê</small>", b.linhas == null ? "—" : String(b.linhas),
          lanc == null ? "—" : (b.linhas != null && lanc >= b.linhas ? chip(String(lanc), "green") : String(lanc))];
      })) + `<p class="section-sub" style="margin-top:8px">A divisão por boletim vem do dossiê impresso; preencha <code>BOLETINS</code> em <code>wwwroot/js/semana.js</code>.</p></div>` +
      `<div class="card glass" style="margin-top:16px"><div class="card-header"><h3>Cuidados de digitação</h3></div>` +
      tab(["Item", "Situação"], CUIDADOS.map(c => [esc(c.txt), c.ok(T) ? chip("feito", "green") : chip("pendente", "amber")])) + `</div>`;
  }

  root.SEMANA = { desenhar, totais, TIPOS, BOLETINS, CONTROLE_13 };
})(window);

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
    { t: "16_rdo_producao", nome: "RDO · produção", data: r => r.data, esperado: { linhas: 13 } },
    { t: "17_equipamentos_apontamento", nome: "Equipamentos · apontamento", data: r => r.data, esperado: { linhas: 51 } },
    { t: "19_estoque_movimentos", nome: "Recebimentos e saídas de estoque", data: r => r.data, esperado: { linhas: 12, extra: "7 entradas + 5 saídas" } },
    { t: "18_compras_pedidos", nome: "Pedidos de compra", data: r => r.data_pedido, esperado: { linhas: 9 } },
    { t: "23_inspecoes_qualidade", nome: "Inspeções (FVS)", data: r => r.data, esperado: { linhas: 2 } },
    { t: "20_custos_apropriados", nome: "Custos apropriados", data: r => r.data, esperado: { linhas: 25, extra: "custo direto R$ 947.734,14 + L00362 (INDIRETO)" } },
    { t: "21_plano_semanal", nome: "Fechamento do plano semanal", data: r => (r.data_inicio_semana === INI ? INI : ""), esperado: { linhas: 6 } },
    { t: "22_restricoes", nome: "Restrições", data: r => (r._manual && ["R019","R021","R025","R028","R032","R033","R038","R061","R063","R065","R066","R071","R092"].includes(r.id_restricao) ? INI : r.data_identificacao), esperado: { linhas: 13, extra: "2 novas + 11 atualizadas" } },
    { t: "24_ocorrencias_seguranca", nome: "Ocorrências de segurança", data: r => r.data, esperado: { linhas: 2 } }
  ];

  // Boletins B1 a B10 do dossiê do G4 (Anexo — Boletins da semana de campo). Cada parte diz a tabela, quantas linhas o boletim tem e como reconhecê-las.
  // Só contam linhas digitadas pela tela (origem TELA). Guia de digitação: docs/boletins-semana-de-campo.md.
  const PACOTES = ["PK0088", "PK0089", "PK0090", "PK0091", "PK0092", "PK0093"];
  const RDO = (dia, mo, prod, eq) => [
    { t: "15_rdo_mao_de_obra", nome: "mão de obra", linhas: mo, f: r => r.data === dia },
    { t: "16_rdo_producao", nome: "produção", linhas: prod, f: r => r.data === dia },
    { t: "17_equipamentos_apontamento", nome: "equipamentos", linhas: eq, f: r => r.data === dia }];
  const em = lista => v => lista.includes(v);
  const BOLETINS = [
    { id: "B1", descricao: "Plano semanal comprometido em 09/11 (6 pacotes)", partes: [{ t: "21_plano_semanal", nome: "pacotes", linhas: 6, f: r => PACOTES.includes(r.id_pacote) }] },
    { id: "B2", descricao: "RDO de 09/11", partes: RDO("2026-11-09", 6, 2, 9) },
    { id: "B3", descricao: "RDO de 10/11 (chuva 21,5 mm)", partes: RDO("2026-11-10", 6, 2, 9) },
    { id: "B4", descricao: "RDO de 11/11", partes: RDO("2026-11-11", 6, 2, 9) },
    { id: "B5", descricao: "RDO de 12/11 (MUN-01, PTA-03 e PTA-04 sem atividade)", partes: RDO("2026-11-12", 8, 3, 12) },
    { id: "B6", descricao: "RDO de 13/11 (inclui A05 = 3,85%)", partes: RDO("2026-11-13", 8, 4, 12) },
    { id: "B7", descricao: "Suprimentos: 9 pedidos, 7 recebimentos e 5 requisições", partes: [
      { t: "18_compras_pedidos", nome: "pedidos", linhas: 9, f: r => em(["PC0056", "PC0116", "PC0143", "PC0082", "PC0105", "PC0058", "PC0039", "PC0102", "PC0111"])(r.id_pedido) },
      { t: "19_estoque_movimentos", nome: "recebimentos", linhas: 7, f: r => r.tipo_movimento === "ENTRADA" && naSemana(r.data) && em(["PC0094", "PC0113", "PC0162", "PC0108", "PC0076", "PC0088", "PC0110"])(r.id_pedido) },
      { t: "19_estoque_movimentos", nome: "requisições", linhas: 5, f: r => r.tipo_movimento === "SAIDA" && /-2026-S46$/.test(r.documento || "") }] },
    { id: "B8", descricao: "Qualidade, segurança e restrições", partes: [
      { t: "23_inspecoes_qualidade", nome: "FVS", linhas: 2, f: r => em(["FVS0031", "FVS0032"])(r.id_inspecao) },
      { t: "24_ocorrencias_seguranca", nome: "ocorrências", linhas: 2, f: r => em(["OC003", "OC004"])(r.id_ocorrencia) },
      { t: "22_restricoes", nome: "restrições", linhas: 13, f: r => em(["R019", "R021", "R025", "R028", "R032", "R033", "R038", "R061", "R063", "R065", "R066", "R071", "R092"])(r.id_restricao) }] },
    { id: "B9", descricao: "Fechamento de custos (L00338 a L00362; L00362 é INDIRETO)", partes: [
      { t: "20_custos_apropriados", nome: "lançamentos", linhas: 25, f: r => { const n = /^L(\d{5})$/.exec(r.id_lancamento || ""); return !!n && +n[1] >= 338 && +n[1] <= 362; } }] },
    { id: "B10", descricao: "Fechamento do plano semanal em 13/11 (realizado = soma dos RDOs)", partes: [{ t: "21_plano_semanal", nome: "pacotes fechados", linhas: 6, f: r => PACOTES.includes(r.id_pacote) && String(r.quantidade_realizada || "") !== "" }] }
  ];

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
      tab(["Boletim", "Conteúdo", "Esperado × lançado pela tela", "Quem lançou", "Situação"], BOLETINS.map(b => {
        const partes = b.partes.map(p => ({ ...p, rows: (T[p.t] || []).filter(r => r._manual && p.f(r)) }));
        const esp = partes.reduce((s, p) => s + p.linhas, 0), lanc = partes.reduce((s, p) => s + Math.min(p.rows.length, p.linhas), 0);
        const quem = [...new Set(partes.flatMap(p => p.rows.map(r => r._by || "—")))];
        return [b.id, esc(b.descricao), partes.map(p => `${esc(p.nome)} ${p.rows.length}/${p.linhas}`).join(" · "),
          quem.map(n => chip(n, "blue")).join(" ") || "—", lanc >= esp ? chip("completo", "green") : lanc ? chip(`${lanc} de ${esp}`, "amber") : chip("não lançado", "red")];
      })) + `<p class="section-sub" style="margin-top:8px">Linhas esperadas tiradas do dossiê do G4. Como digitar cada boletim: <code>docs/boletins-semana-de-campo.md</code>.</p></div>` +
      `<div class="card glass" style="margin-top:16px"><div class="card-header"><h3>Cuidados de digitação</h3></div>` +
      tab(["Item", "Situação"], CUIDADOS.map(c => [esc(c.txt), c.ok(T) ? chip("feito", "green") : chip("pendente", "amber")])) + `</div>`;
  }

  root.SEMANA = { desenhar, totais, TIPOS, BOLETINS, CONTROLE_13 };
})(window);

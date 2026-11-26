/* Ferramentas do Copiloto (onda 3, item 4, 26/11/2026). SOMENTE LEITURA: cada uma chama funções do calc.js do site (P) sobre as tabelas já lidas.
 * Nunca há SQL livre: o modelo só escolhe a ferramenta e os parâmetros abaixo. Cada resposta traz "fonte: tabela, filtro".
 * Roda na Edge Function copiloto (Deno) e no Node (teste local).
 */
(function (root) {
  "use strict";
  const r3 = x => (typeof x === "number" ? (isFinite(x) ? Math.round(x * 1000) / 1000 : null) : x);
  const limpa = o => JSON.parse(JSON.stringify(o, (k, v) => r3(v)));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const okData = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));

  const DECLARACOES = [
    { name: "pedidos_atrasados", description: "Pedidos de compra em aberto com data prometida já vencida (atrasados), na data de status. Opcional: filtrar por fornecedor (ex.: F03).",
      parameters: { type: "object", properties: { fornecedor: { type: "string", description: "código do fornecedor, ex.: F03 (opcional)" }, data: { type: "string", description: "AAAA-MM-DD (opcional; padrão = data de status)" } } } },
    { name: "rup_por_encarregado", description: "RUP real ÷ orçada (desvio de produtividade) agrupada por encarregado, na data de status. >1 = pior que o orçado.",
      parameters: { type: "object", properties: { data: { type: "string", description: "AAAA-MM-DD (opcional)" } } } },
    { name: "ppc_semana", description: "PPC (percentual de pacotes concluídos) de uma semana do plano semanal, com os pacotes e as causas de não cumprimento.",
      parameters: { type: "object", properties: { semana: { type: "string", description: "semana no formato 2026-S45 (aceita só o número, ex.: 45)" } }, required: ["semana"] } },
    { name: "evm_fase", description: "Valor agregado por fase (orçamento, VP, VA, CR, IDP, IDC, avanço físico) numa data.",
      parameters: { type: "object", properties: { data: { type: "string", description: "AAAA-MM-DD (opcional; padrão = data de status)" } } } },
    { name: "equipamento_tipo", description: "Indicadores de um tipo de equipamento de obra (disponibilidade, utilização, falhas, MTBF, MTTR, custo ocioso) até uma data. Tipos: GUI, PTA, CAM, ROL, RET, MUN etc.",
      parameters: { type: "object", properties: { tipo: { type: "string", description: "tipo do equipamento, ex.: PTA" }, data: { type: "string", description: "AAAA-MM-DD (opcional)" } }, required: ["tipo"] } },
    { name: "zona_avanco", description: "Avanço físico real × previsto de uma zona do canteiro (ex.: GALPAO, PATIO, PCH, PED) numa data, com as atividades da zona.",
      parameters: { type: "object", properties: { zona: { type: "string", description: "código ou nome da zona" }, data: { type: "string", description: "AAAA-MM-DD (opcional)" } }, required: ["zona"] } },
  ];

  // P = calc.js; M = P.build(T); D = data de status escolhida no site
  function executar(nome, a, P, M, D) {
    a = a || {}; const d = okData(a.data) ? a.data : D;
    if (nome === "pedidos_atrasados") {
      const C = P.compras(M, d, { margemDu: 5, margemF03Du: 10, alertaDu: 10, previsao: P.previsao(M, d) }), f = String(a.fornecedor || "").trim().toUpperCase();
      const l = C.atrasados.filter(p => !f || String(p.forn).toUpperCase() === f).map(p => ({ pedido: p.id, material: p.mat, fornecedor: p.forn, atividade: p.ida, prometido: p.prom, dias_atraso: p.atraso, valor_rs: p.valor }));
      return { dados: { total: l.length, pedidos: l.slice(0, 25) }, fonte: `tabela 18 (pedidos) e 19 (entradas), em aberto com prometido antes de ${dbr(d)}${f ? ", fornecedor " + f : ""}` };
    }
    if (nome === "rup_por_encarregado") {
      const R = P.rup(M, P.evm(M, d), d);
      return { dados: R.porEnc.map(e => ({ encarregado: e.enc, atividades: e.n, hh_real: e.hh, hh_orcado_equivalente: e.hhEquiv, desvio: e.desvio })), fonte: `tabelas 15 e 16 × RUP orçada da tabela 03, até ${dbr(d)}, por encarregado` };
    }
    if (nome === "ppc_semana") {
      const s = String(a.semana || "").trim(), alvo = /^\d{1,2}$/.test(s) ? "2026-S" + s.padStart(2, "0") : s.toUpperCase();
      const Q = P.ppc(M, "2099-12-31"), w = Q.semanas.find(x => String(x.semana).toUpperCase() === alvo);
      if (!w) return { dados: { erro: "semana não encontrada", semanas_disponiveis: Q.semanas.map(x => x.semana) }, fonte: "tabela 21, todas as semanas" };
      const pac = M.g("21_plano_semanal").filter(r => r.semana === w.semana).map(r => ({ pacote: r.id_pacote, atividade: r.id_atividade, concluido: r.concluido === "1", causa: r.causa_nao_cumprimento || "" }));
      return { dados: { semana: w.semana, inicio: w.ini, concluidos: w.ok, pacotes: w.n, ppc: w.ppc, meta: Q.meta, pacotes_lista: pac }, fonte: `tabela 21 (plano semanal), semana ${w.semana}` };
    }
    if (nome === "evm_fase") {
      const E = P.evm(M, d);
      return { dados: { data: d, fases: P.porFase(E).map(f => ({ fase: f.fase, orcamento: f.bac, vp: f.vp, va: f.va, cr: f.cr, idp: f.vp ? f.va / f.vp : null, idc: f.cr ? f.va / f.cr : null, fisico: f.av, previsto: f.plan })) },
        fonte: `tabelas 12, 16 e 20, até ${dbr(d)}, por fase` };
    }
    if (nome === "equipamento_tipo") {
      const t = String(a.tipo || "").trim().toUpperCase(), lista = P.equipamentosPorTipo(M, d), o = lista.find(x => String(x.tipo).toUpperCase() === t);
      if (!o) return { dados: { erro: "tipo não encontrado", tipos: lista.map(x => x.tipo) }, fonte: `tabela 17, até ${dbr(d)}` };
      const un = P.equipamentos(M, d).filter(e => String(e.tipo).toUpperCase() === t).map(e => ({ id: e.id, disponibilidade: e.disponibilidade, utilizacao: e.utilizacao, falhas: e.falhas, preventiva_vencida: e.preventivaVencida }));
      return { dados: { ...o, unidades_lista: un }, fonte: `tabela 17 (apontamento de equipamentos), tipo ${t}, até ${dbr(d)}` };
    }
    if (nome === "zona_avanco") {
      const q = String(a.zona || "").trim().toUpperCase(), Z = P.zonas(M, d), z = Z.find(x => String(x.id).toUpperCase() === q) || Z.find(x => String(x.nome || "").toUpperCase().includes(q));
      if (!z) return { dados: { erro: "zona não encontrada", zonas: Z.map(x => x.id) }, fonte: `tabela 13, até ${dbr(d)}` };
      return { dados: { zona: z.id, nome: z.nome, tipo: z.tipo, orcamento: z.bac, fisico: z.av, previsto: z.plan, atividades: z.atividades }, fonte: `tabelas 13, 03 e 16, zona ${z.id}, até ${dbr(d)}` };
    }
    return { dados: { erro: "ferramenta desconhecida" }, fonte: "—" };
  }
  root.FERRAMENTAS = { DECLARACOES, executar: (n, a, P, M, D) => { const r = executar(n, a, P, M, D); return { dados: limpa(r.dados), fonte: r.fonte }; } };
  if (typeof module !== "undefined" && module.exports) module.exports = root.FERRAMENTAS;
})(typeof window !== "undefined" ? window : globalThis);

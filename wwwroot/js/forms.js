/* Formulários de lançamento (semana de campo) e regras de tratamento na importação.
 * Campo: k = coluna do CSV; t = tipo (date, text, int, num, sel, ref); ref = de onde vem a lista; auto = id sequencial.
 */
(function (root) {
  "use strict";
  const REF = { // listas de apoio: tabela, campo-chave, campo-rótulo
    atividades: ["03_atividades", "id_atividade", "nome_atividade"], funcoes: ["05_funcoes_mao_de_obra", "funcao", "nome_funcao"],
    equipamentos: ["06_equipamentos", "id_equipamento", "descricao"], materiais: ["08_materiais", "id_material", "descricao"],
    fornecedores: ["10_fornecedores", "id_fornecedor", "nome_fornecedor"], pedidos: ["18_compras_pedidos", "id_pedido", "id_material"], zonas: ["13_layout_zonas", "id_zona", "nome_zona"],
  };
  const CAUSAS = ["", "TERCEIROS", "CHUVA", "EQUIPAMENTO", "PRODUTIVIDADE", "SERVICO ANTERIOR", "PROJETO", "LICENCA", "MATERIAL", "MAO DE OBRA"];
  const f = (k, t, o) => Object.assign({ k, t }, o || {});
  const FORMS = {
    "15_rdo_mao_de_obra": { titulo: "RDO · Mão de obra", campos: [f("data", "date", { sticky: 1 }), f("id_atividade", "ref", { ref: "atividades", sticky: 1 }), f("funcao", "ref", { ref: "funcoes" }),
      f("efetivo_previsto", "int"), f("efetivo_presente", "int"), f("horas_normais", "num"), f("horas_extras", "num", { def: 0 })] },
    "16_rdo_producao": { titulo: "RDO · Produção e ocorrências", campos: [f("data", "date", { sticky: 1 }), f("id_atividade", "ref", { ref: "atividades", sticky: 1 }), f("quantidade_executada", "num"),
      f("ocorrencia", "sel", { opts: ["", "CHUVA", "FALHA_EQUIPAMENTO", "RETRABALHO"], opc: 1 }), f("horas_perdidas_chuva", "num", { def: 0 }), f("horas_perdidas_equipamento", "num", { def: 0 }),
      f("horas_paradas_material", "num", { def: 0 }), f("hh_retrabalho", "num", { def: 0 }), f("observacao", "text", { opc: 1 })] },
    "17_equipamentos_apontamento": { titulo: "Equipamentos · Apontamento diário", campos: [f("data", "date", { sticky: 1 }), f("id_equipamento", "ref", { ref: "equipamentos" }), f("id_atividade", "ref", { ref: "atividades", sticky: 1 }),
      f("horas_disponiveis", "num", { def: 8 }), f("horas_operando", "num"), f("horas_manutencao_corretiva", "num", { def: 0 }), f("horas_manutencao_preventiva", "num", { def: 0 }),
      f("horas_ociosas", "num", { def: 0 }), f("numero_falhas", "int", { def: 0 }), f("horimetro", "num")] },
    "18_compras_pedidos": { titulo: "Suprimentos · Pedido de compra", campos: [f("id_pedido", "text", { auto: ["PC", 4] }), f("id_material", "ref", { ref: "materiais" }), f("id_atividade", "ref", { ref: "atividades" }),
      f("id_fornecedor", "ref", { ref: "fornecedores" }), f("comprador", "text"), f("tipo_pedido", "sel", { opts: ["PROGRAMADO", "REPOSICAO"] }), f("data_requisicao", "date"), f("data_pedido", "date"),
      f("data_necessidade_obra", "date"), f("data_prometida", "date"), f("data_entrega", "date", { opc: 1 }), f("quantidade_pedida", "num"), f("preco_unitario_rs", "num"),
      f("frete_rs", "num", { def: 0 }), f("frete_expresso", "sel", { opts: ["0", "1"], def: "0" }), f("quantidade_rejeitada_fvm", "num", { opc: 1 })] },
    "19_estoque_movimentos": { titulo: "Suprimentos · Recebimento e saída de estoque", campos: [f("data", "date", { sticky: 1 }), f("id_material", "ref", { ref: "materiais" }),
      f("tipo_movimento", "sel", { opts: ["ENTRADA", "SAIDA"], def: "ENTRADA" }), f("quantidade", "num"), f("id_atividade", "ref", { ref: "atividades", opc: 1 }),
      f("id_pedido", "ref", { ref: "pedidos", opc: 1 }), f("documento", "text")] },
    "20_custos_apropriados": { titulo: "Custos · Lançamento apropriado", campos: [f("id_lancamento", "text", { auto: ["L", 5] }), f("data", "date", { sticky: 1 }), f("id_atividade", "ref", { ref: "atividades", opc: 1 }),
      f("codigo_eap", "text", { de: "codigo_eap" }), f("categoria", "sel", { opts: ["MATERIAL", "MAO_DE_OBRA", "EQUIPAMENTO", "SUBCONTRATO", "INDIRETO"] }), f("valor_rs", "num"), f("documento", "text"),
      f("fornecedor", "text", { opc: 1 }), f("descricao", "text")] },
    "21_plano_semanal": { titulo: "Plano semanal (Last Planner)", campos: [f("id_pacote", "text", { auto: ["PK", 4] }), f("semana", "text", { ph: "2026-S46", sticky: 1 }), f("data_inicio_semana", "date", { sticky: 1 }),
      f("id_atividade", "ref", { ref: "atividades" }), f("encarregado", "text", { de: "encarregado" }), f("unidade", "text", { de: "unidade" }), f("meta_quantidade", "num"), f("quantidade_realizada", "num"),
      f("concluido", "sel", { opts: ["1", "0"] }), f("causa_nao_cumprimento", "sel", { opts: CAUSAS, opc: 1 })] },
    "22_restricoes": { titulo: "Restrições do lookahead", campos: [f("id_restricao", "text", { auto: ["R", 3] }), f("id_atividade", "ref", { ref: "atividades" }),
      f("tipo_restricao", "sel", { opts: ["EQUIPE", "MATERIAL", "PROJETO", "EQUIPAMENTO", "LICENCA"] }), f("responsavel", "text"), f("data_identificacao", "date"), f("data_necessaria", "date"),
      f("data_remocao", "date", { opc: 1 }), f("status", "sel", { opts: ["EM_ANDAMENTO", "BLOQUEIA", "REMOVIDA"] })] },
    "23_inspecoes_qualidade": { titulo: "Qualidade · Inspeção de serviço (FVS)", campos: [f("id_inspecao", "text", { auto: ["FVS", 4] }), f("data", "date", { sticky: 1 }), f("id_atividade", "ref", { ref: "atividades" }),
      f("id_zona", "ref", { ref: "zonas", de: "id_zona", opc: 1 }), f("lote", "int"), f("encarregado", "text", { de: "encarregado" }), f("itens_verificados", "int"), f("itens_reprovados", "int", { def: 0 }),
      f("resultado", "sel", { opts: ["APROVADO", "REPROVADO"] }), f("hh_retrabalho_estimado", "num", { def: 0 })] },
    "24_ocorrencias_seguranca": { titulo: "Segurança · Ocorrência", campos: [f("id_ocorrencia", "text", { auto: ["OC", 3] }), f("data", "date", { sticky: 1 }),
      f("tipo", "sel", { opts: ["QUASE_ACIDENTE", "ACIDENTE_SEM_AFASTAMENTO", "ACIDENTE_COM_AFASTAMENTO"] }), f("id_atividade", "ref", { ref: "atividades" }), f("funcao_envolvida", "ref", { ref: "funcoes" }),
      f("dias_perdidos", "int", { def: 0 }), f("houve_hora_extra_no_dia", "sel", { opts: ["0", "1"], def: "0" }), f("chuva_no_dia", "sel", { opts: ["0", "1"], def: "0" })] },
  };

  const num = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : NaN; };
  const data = v => /^\d{4}-\d{2}-\d{2}$/.test(v);
  // validação por tabela: devolve lista de problemas (vazia = pode salvar)
  function validar(tabela, d, T) {
    const e = [], F = FORMS[tabela]; if (!F) return e;
    F.campos.forEach(c => {
      const v = String(d[c.k] == null ? "" : d[c.k]).trim();
      if (!v) { if (!c.opc && !c.auto && !c.de) e.push(`${c.k}: obrigatório`); return; }
      if (c.t === "date" && !data(v)) e.push(`${c.k}: use AAAA-MM-DD`);
      if ((c.t === "num" || c.t === "int") && isNaN(num(v))) e.push(`${c.k}: número inválido`);
      if (c.t === "int" && !isNaN(num(v)) && num(v) % 1) e.push(`${c.k}: inteiro`);
      if ((c.t === "num" || c.t === "int") && num(v) < 0) e.push(`${c.k}: não pode ser negativo`);
    });
    const g = k => num(d[k]);
    if (tabela === "15_rdo_mao_de_obra") { if (g("efetivo_presente") > g("efetivo_previsto") * 1.5 + 1) e.push("efetivo_presente muito acima do previsto: confira"); if (g("horas_normais") > g("efetivo_presente") * 8 + 0.01) e.push("horas_normais passam de 8 h por pessoa presente"); if (g("horas_extras") > g("efetivo_presente") * 2 + 0.01) e.push("horas_extras passam de 2 h por pessoa (limite do projeto)"); }
    if (tabela === "17_equipamentos_apontamento") { const s = g("horas_operando") + g("horas_manutencao_corretiva") + g("horas_manutencao_preventiva") + g("horas_ociosas"); if (Math.abs(s - g("horas_disponiveis")) > 0.11) e.push(`operando + manutenção + ociosas = ${s.toFixed(1)} h, diferente das ${g("horas_disponiveis")} h disponíveis`); }
    if (tabela === "20_custos_apropriados" && d.categoria !== "INDIRETO" && !String(d.id_atividade || "").trim()) e.push("custo direto precisa de atividade (centro de custo DIVERSOS não vale)");
    if (tabela === "23_inspecoes_qualidade" && g("itens_reprovados") > g("itens_verificados")) e.push("itens reprovados maiores que os verificados");
    if (tabela === "16_rdo_producao" && d.id_atividade && T) { // alerta de digitação: valor muito acima do normal da atividade
      const q = g("quantidade_executada"), l = (T["16_rdo_producao"] || []).filter(r => r.id_atividade === d.id_atividade).map(r => num(r.quantidade_executada)).filter(x => x > 0).sort((a, b) => a - b);
      if (l.length > 5 && q > 3 * l[Math.floor(l.length / 2)]) e.push(`quantidade ${q} é mais de 3× a mediana da atividade (${l[Math.floor(l.length / 2)].toFixed(1)}): possível erro de digitação`);
    }
    return e;
  }
  function proximoId(tabela, T) {
    const c = FORMS[tabela].campos.find(x => x.auto); if (!c) return ""; const [pre, pad] = c.auto;
    const n = (T[tabela] || []).map(r => parseInt(String(r[c.k] || "").replace(/\D/g, ""), 10)).filter(x => !isNaN(x)).reduce((m, x) => Math.max(m, x), 0) + 1;
    return pre + String(n).padStart(pad, "0");
  }

  /* ---------- tratamento na importação (as mesmas regras do scripts/tratar_dados.py) ---------- */
  function tratar(tabela, linhas, T) {
    const log = [], semDup = [], vistos = new Set(), P = root.PCP;
    linhas.forEach(r => {
      Object.keys(r).forEach(k => { if (typeof r[k] === "string" && r[k] !== r[k].trim()) { r[k] = r[k].trim(); } });
      const h = root.Store.hashRow(r);
      if (vistos.has(h)) log.push({ regra: "Linha duplicada removida", detalhe: JSON.stringify(r) }); else { vistos.add(h); semDup.push(r); }
    });
    let l = semDup;
    if (tabela === "16_rdo_producao") {
      const md = {}; const g = {}; (T["16_rdo_producao"] || []).concat(l).forEach(r => { const q = P.num(r.quantidade_executada); if (q > 0) (g[r.id_atividade] ||= []).push(q); });   // mediana usa o histórico já gravado + o arquivo
      Object.entries(g).forEach(([k, v]) => { v.sort((a, b) => a - b); md[k] = v[Math.floor(v.length / 2)]; });
      l.forEach(r => { const q = P.num(r.quantidade_executada), m = md[r.id_atividade];
        if (m && q > 3 * m && q / 10 >= 0.4 * m && q / 10 <= 1.5 * m) { log.push({ regra: "Quantidade 10× a normal corrigida", detalhe: `${r.data} ${r.id_atividade}: ${q} → ${(q / 10).toFixed(3)}` }); r.quantidade_executada = String(Math.round(q * 100) / 1000); } });
    }
    if (tabela === "21_plano_semanal") l.forEach(r => { const n = String(r.causa_nao_cumprimento || "").replace(/\s+/g, " ").trim().toUpperCase(); if (n !== r.causa_nao_cumprimento) { log.push({ regra: "Causa padronizada", detalhe: `${r.id_pacote}: '${r.causa_nao_cumprimento}' → '${n}'` }); r.causa_nao_cumprimento = n; } });
    if (tabela === "20_custos_apropriados") {
      const atv = {}; (T["03_atividades"] || []).forEach(a => { atv[a.id_atividade] = a; });
      l.forEach(r => { if (String(r.codigo_eap).toUpperCase() !== "DIVERSOS") return;
        const m = String(r.documento).match(/^RM-(A\d+)-/); let ida = m && m[1];
        const q = String(r.documento).match(/^LOC-([A-Z]+-\d+)-/);
        if (!ida && q) { const dt = P.ymd(r.data), ini = P.addDias(dt, -7); const w = (T["17_equipamentos_apontamento"] || []).filter(x => x.id_equipamento === q[1] && P.ymd(x.data) <= dt && P.ymd(x.data) > ini);
          const c = {}; w.forEach(x => { c[x.id_atividade] = (c[x.id_atividade] || 0) + 1; }); ida = Object.entries(c).sort((a, b) => b[1] - a[1]).map(x => x[0])[0]; }
        if (ida && atv[ida]) { log.push({ regra: "Custo em DIVERSOS apropriado", detalhe: `${r.id_lancamento} → ${ida}` }); r.id_atividade = ida; r.codigo_eap = atv[ida].codigo_eap; }
        else log.push({ regra: "Custo em DIVERSOS sem solução (mantido)", detalhe: r.id_lancamento }); });
    }
    return { linhas: l, log };
  }

  root.FORMS = { FORMS, REF, CAUSAS, validar, proximoId, tratar };
})(window);

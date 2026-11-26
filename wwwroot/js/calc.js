/* Motor de cálculo do PCP · Terminal Baía Norte (G4).
 * Funções puras: recebem as tabelas (arrays de objetos, nomes de coluna = CSV do dossiê) e a data de status.
 * Roda no navegador (window.PCP) e no Node (module.exports), para poder testar sem tela.
 */
(function (root) {
  "use strict";

  /* ---------- utilitários ---------- */
  const num = v => {
    if (typeof v === "number") return isFinite(v) ? v : 0;
    if (v == null) return 0;
    let s = String(v).trim(); if (!s) return 0;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    const n = parseFloat(s); return isFinite(n) ? n : 0;
  };
  const ymd = v => {
    if (v == null || v === "") return null;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    const s = String(v).trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
  };
  const ms = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const diasEntre = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);          // b - a, em dias corridos
  const addDias = (s, n) => new Date(ms(s) + n * 864e5).toISOString().slice(0, 10);
  const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").trim().replace(/\s+/g, " ").toUpperCase();
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const soma = (l, f) => l.reduce((s, x) => s + (typeof f === "function" ? f(x) : x[f]), 0);
  const div = (a, b) => (b ? a / b : NaN);
  const isoSemana = d => d; // (semana de negócio vem do dossiê: "2026-S45")

  /* ---------- modelo ---------- */
  function build(T) {
    const g = n => T[n] || [];
    const P = {}; g("01_projeto_parametros").forEach(r => { P[r.parametro] = r.valor; });
    const jornada = num(P.jornada_h_dia) || 8;

    // calendário: dia útil do projeto ↔ data
    const cal = g("11_calendario").map(r => ({ d: ymd(r.data), du: (r.dia_util_projeto === "" || r.dia_util_projeto == null) ? null : num(r.dia_util_projeto), chuva: num(r.chuva_mm) }))
      .filter(r => r.d).sort((a, b) => (a.d < b.d ? -1 : 1));
    const duDate = {}; let last = 0; cal.forEach(r => { if (r.du) { duDate[r.du] = r.d; last = Math.max(last, r.du); } r.duAcum = r.du || last; });
    const duMax = last;
    const duDeData = d => { // último dia útil do projeto até a data
      if (!d) return 0; let lo = 0, hi = cal.length - 1, res = 0;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (cal[m].d <= d) { res = cal[m].duAcum; lo = m + 1; } else hi = m - 1; }
      return res;
    };
    const dataDeDu = n => n < 1 ? (duDate[1] || null) : (duDate[n] || addDias(duDate[duMax], Math.ceil((n - duMax) * 7 / 5)));

    // atividades + CPM da linha de base
    const orc = {}; g("12_orcamento_linha_de_base").forEach(r => { orc[r.id_atividade] = r; });
    const equipe = {}; g("07_atividade_recursos").forEach(r => { if (r.tipo_recurso === "MAO_DE_OBRA") equipe[r.id_atividade] = (equipe[r.id_atividade] || 0) + num(r.quantidade); });
    const acts = g("03_atividades").map(r => {
      const qtd = num(r.quantidade_orcada), rup = num(r.rup_orcada_hh_un), fixa = r.tipo_duracao === "FIXA";
      const dur = fixa ? Math.max(1, Math.round(num(r.duracao_fixa_du))) : Math.max(1, Math.ceil(qtd * rup / ((equipe[r.id_atividade] || 1) * jornada) - 1e-9));
      const o = orc[r.id_atividade] || {};
      return { id: r.id_atividade, eap: r.codigo_eap, nome: r.nome_atividade, fase: r.fase, zona: r.id_zona || null, un: r.unidade, qtd, rup, fixa, dur,
        regime: r.regime_execucao, enc: r.encarregado || "—", lotes: num(r.numero_lotes_inspecao),
        bac: num(o.custo_total_rs), bacMdo: num(o.custo_mao_de_obra_rs), bacMat: num(o.custo_material_rs), hhOrc: qtd * rup };
    });
    const A = {}; acts.forEach(a => { A[a.id] = a; });
    const preds = {}, succs = {}; acts.forEach(a => { preds[a.id] = []; succs[a.id] = []; });
    g("04_dependencias").forEach(r => {
      const s = r.id_atividade_sucessora, p = r.id_atividade_predecessora; if (!A[s] || !A[p]) return;
      const d = { p, s, tipo: r.tipo_dependencia, lag: num(r.defasagem_du) }; preds[s].push(d); succs[p].push(d);
    });
    const memoES = {};
    const es = id => {
      if (memoES[id]) return memoES[id]; let v = 1;
      preds[id].forEach(d => { v = Math.max(v, d.tipo === "TI" ? es(d.p) + A[d.p].dur + d.lag : es(d.p) + d.lag); });
      return (memoES[id] = v);
    };
    acts.forEach(a => { a.es = es(a.id); a.ef = a.es + a.dur - 1; });
    const fim = Math.max(...acts.map(a => a.ef));
    const memoLS = {};
    const ls = id => {
      if (memoLS[id] != null) return memoLS[id]; const a = A[id]; let v = fim - a.dur + 1;
      succs[id].forEach(d => { v = Math.min(v, d.tipo === "TI" ? ls(d.s) - d.lag - a.dur : ls(d.s) - d.lag); });
      return (memoLS[id] = v);
    };
    acts.forEach(a => { a.ls = ls(a.id); a.folga = a.ls - a.es; a.critica = a.folga <= 0; a.dataInicio = dataDeDu(a.es); a.dataFim = dataDeDu(a.ef); });

    // produção acumulada por atividade (RDO produção, tabela 16)
    const prod = {};
    g("16_rdo_producao").forEach(r => { const d = ymd(r.data); if (!d) return; (prod[r.id_atividade] ||= []).push({ d, q: num(r.quantidade_executada) }); });
    Object.values(prod).forEach(l => { l.sort((a, b) => (a.d < b.d ? -1 : 1)); let c = 0; l.forEach(x => { c += x.q; x.c = c; }); });
    const cumQ = (id, D) => { const l = prod[id]; if (!l) return 0; let lo = 0, hi = l.length - 1, res = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (l[m].d <= D) { res = l[m].c; lo = m + 1; } else hi = m - 1; } return res; };

    // custos apropriados por atividade
    const custos = g("20_custos_apropriados").map(r => ({ d: ymd(r.data), ida: r.id_atividade || null, cat: r.categoria, v: num(r.valor_rs), eap: r.codigo_eap, doc: r.documento })).filter(r => r.d);
    const hhRows = g("15_rdo_mao_de_obra").map(r => ({ d: ymd(r.data), ida: r.id_atividade, f: r.funcao, prev: num(r.efetivo_previsto), pres: num(r.efetivo_presente), hn: num(r.horas_normais), he: num(r.horas_extras) })).filter(r => r.d);

    return { T, g, P, jornada, cal, duDeData, dataDeDu, duMax, acts, A, preds, succs, fim, prod, cumQ, custos, hhRows, orc };
  }

  /* ---------- valor agregado ---------- */
  function evm(M, D) {
    const du = M.duDeData(D);
    const cr = {}, crTot = { dir: 0, ind: 0 };
    M.custos.forEach(c => { if (c.d > D) return; if (c.cat === "INDIRETO") crTot.ind += c.v; else { crTot.dir += c.v; if (c.ida) cr[c.ida] = (cr[c.ida] || 0) + c.v; } });
    const lista = M.acts.map(a => {
      const q = M.cumQ(a.id, D), av = a.qtd ? clamp(q / a.qtd, 0, 1) : 0, plan = clamp((du - a.es + 1) / a.dur, 0, 1);
      return { ...a, q, av, plan, vp: plan * a.bac, va: av * a.bac, cr: cr[a.id] || 0 };
    });
    const bac = soma(lista, "bac"), vp = soma(lista, "vp"), va = soma(lista, "va"), crD = crTot.dir;
    const idp = div(va, vp), idc = div(va, crD);
    return { D, du, lista, bac, vp, va, cr: crD, crIndireto: crTot.ind, idp, idc, eac: isFinite(idc) ? bac / idc : NaN,
      avancoReal: div(va, bac), avancoPlan: div(vp, bac), terminoIdp: isFinite(idp) && idp > 0 ? Math.round(M.fim / idp) : NaN };
  }
  function curvaS(M, Dstatus) {
    const ini = M.dataDeDu(1), fimD = M.dataDeDu(M.fim + 10), out = { lab: [], vp: [], va: [], cr: [] };
    for (let d = ini; d <= fimD; d = addDias(d, 7)) {
      const dd = d > Dstatus ? null : d, e = evm(M, d);
      out.lab.push(d); out.vp.push(e.vp); out.va.push(dd ? e.va : null); out.cr.push(dd ? e.cr : null);
    }
    return out;
  }
  function porFase(E) {
    const f = {}; E.lista.forEach(a => { const o = (f[a.fase] ||= { fase: a.fase, bac: 0, vp: 0, va: 0, cr: 0 }); o.bac += a.bac; o.vp += a.vp; o.va += a.va; o.cr += a.cr; });
    return Object.values(f).map(o => ({ ...o, av: div(o.va, o.bac), plan: div(o.vp, o.bac) }));
  }


  /* ---------- previsão de término (rede atualizada na data de status) ----------
   * Concluídas: datas reais. Em andamento: ritmo médio real desde o início (quantidade ÷ dias úteis).
   * Não iniciadas: duração do plano, a partir do 1º dia útil depois do status. Sem nivelamento de efetivo. */
  function previsao(M, D) {
    const duHoje = M.duDeData(D), by = {};
    M.acts.forEach(a => {
      const l = M.prod[a.id] || [], q = M.cumQ(a.id, D), eps = Math.max(1e-6, a.qtd * 1e-4);
      if (l.length && l[0].d <= D) {
        const ini = M.duDeData(l[0].d);
        if (q >= a.qtd - eps) { const f = l.find(x => x.c >= a.qtd - eps); by[a.id] = { estado: "concluída", es: ini, ef: M.duDeData(f.d) }; }
        else { const ritmo = q / Math.max(1, duHoje - ini + 1), resta = Math.max(1, Math.ceil((a.qtd - q) / ritmo));
          by[a.id] = { estado: "em andamento", es: ini, ef: duHoje + resta, ritmo, planoRitmo: a.qtd / a.dur, pctRitmo: ritmo / (a.qtd / a.dur) }; }
      } else by[a.id] = { estado: "não iniciada" };
    });
    const memo = {};
    const es = id => {
      if (memo[id] != null) return memo[id]; const a = M.A[id], b = by[id];
      if (b.estado !== "não iniciada") return (memo[id] = b.es);
      let v = duHoje + 1;
      M.preds[id].forEach(d => { const p = M.A[d.p], bp = by[d.p]; const efp = bp.estado === "não iniciada" ? es(d.p) + p.dur - 1 : bp.ef;
        v = Math.max(v, d.tipo === "TI" ? efp + 1 + d.lag : es(d.p) + d.lag); });
      return (memo[id] = v);
    };
    const dur = id => { const b = by[id]; return b.estado === "não iniciada" ? M.A[id].dur : b.ef - b.es + 1; };
    M.acts.forEach(a => { const b = by[a.id]; b.es = es(a.id); if (b.estado === "não iniciada") b.ef = b.es + M.A[a.id].dur - 1; b.dur = dur(a.id); });
    const fim = Math.max(...M.acts.map(a => by[a.id].ef)), lsm = {};
    const ls = id => { if (lsm[id] != null) return lsm[id]; let v = fim - by[id].dur + 1;
      M.succs[id].forEach(d => { v = Math.min(v, d.tipo === "TI" ? ls(d.s) - d.lag - by[id].dur : ls(d.s) - d.lag); }); return (lsm[id] = v); };
    M.acts.forEach(a => { const b = by[a.id]; b.ls = ls(a.id); b.folga = b.ls - b.es; b.dataInicio = M.dataDeDu(b.es); b.dataFim = M.dataDeDu(b.ef); });
    const contrato = ymd(M.P.data_contratual_entrega), duContrato = M.duDeData(contrato);
    return { by, fim, dataFim: M.dataDeDu(fim), atrasoBase: fim - M.fim, duContrato, atrasoContrato: fim - duContrato,
      multa: Math.max(0, fim - duContrato) * num(M.P.multa_atraso_dia_rs), critica: M.acts.filter(a => by[a.id].folga <= 0 && by[a.id].estado !== "concluída").map(a => a.id) };
  }

  /* ---------- previsão nivelada (26/11, J28): a previsao() acima, com o efetivo do canteiro limitado (padrão 185 pessoas) ----------
   * Programação serial por menor folga (SGS serial): as atividades em andamento continuam como estão, com sua equipe;
   * as não iniciadas entram em ordem de menor folga da previsao() (empate: início mais cedo) no primeiro dia em que
   * (a) as predecessoras permitem (TI/II com defasagem) e (b) a equipe da tabela 07 cabe no limite em todos os dias da duração.
   * Atividades sem equipe própria (contratadas) não ocupam o canteiro. opt.ajuste(a) permite mudar duração/equipe (cenários). */
  function previsaoNivelada(M, D, opt = {}) {
    const limite = opt.limite || 185, base = opt.base || previsao(M, D), duHoje = M.duDeData(D), by = {};
    const equipe = {}; M.g("07_atividade_recursos").forEach(r => { if (r.tipo_recurso === "MAO_DE_OBRA") equipe[r.id_atividade] = (equipe[r.id_atividade] || 0) + num(r.quantidade); });
    const uso = {}, ocupa = (ini, fim, n) => { for (let d = ini; d <= fim; d++) uso[d] = (uso[d] || 0) + n; }, cabe = (ini, fim, n) => { for (let d = ini; d <= fim; d++) if ((uso[d] || 0) + n > limite) return false; return true; };
    const ajuste = opt.ajuste || (() => null), removidas = opt.semDependencia || {};
    // 1) concluídas e em andamento: datas da previsao(); em andamento ocupam a equipe até o fim
    M.acts.forEach(a => { const b = base.by[a.id], aj = ajuste(a, b) || {};
      if (b.estado === "concluída") by[a.id] = { estado: b.estado, es: b.es, ef: b.ef, equipe: 0 };
      else if (b.estado === "em andamento") { const resta = Math.max(1, aj.restante != null ? aj.restante : b.ef - duHoje), n = aj.equipe != null ? aj.equipe : (equipe[a.id] || 0);
        by[a.id] = { estado: b.estado, es: b.es, ef: duHoje + resta, equipe: n }; ocupa(duHoje + 1, duHoje + resta, n); } });
    // 2) não iniciadas: serial por menor folga, respeitando a rede e o limite
    const pend = M.acts.filter(a => !by[a.id]).map(a => a.id), feitas = new Set(Object.keys(by));
    while (pend.length) {
      const prontas = pend.filter(id => M.preds[id].every(d => removidas[d.s + "<" + d.p] || feitas.has(d.p)));
      if (!prontas.length) break; // ciclo (não deve acontecer)
      prontas.sort((x, y) => (base.by[x].folga - base.by[y].folga) || (base.by[x].es - base.by[y].es) || (x < y ? -1 : 1));
      const id = prontas[0], a = M.A[id], aj = ajuste(a, base.by[id]) || {};
      const dur = Math.max(1, aj.duracao != null ? aj.duracao : a.dur); let n = aj.equipe != null ? aj.equipe : (equipe[id] || 0);
      let ini = duHoje + 1;
      M.preds[id].forEach(d => { if (removidas[d.s + "<" + d.p]) return; const p = by[d.p]; ini = Math.max(ini, d.tipo === "TI" ? p.ef + 1 + d.lag : p.es + d.lag); });
      if (n > limite) n = limite;
      while (n > 0 && !cabe(ini, ini + dur - 1, n)) ini++;
      by[id] = { estado: "não iniciada", es: ini, ef: ini + dur - 1, equipe: n }; ocupa(ini, ini + dur - 1, n);
      feitas.add(id); pend.splice(pend.indexOf(id), 1);
    }
    const fim = Math.max(...Object.values(by).map(b => b.ef)), contrato = ymd(M.P.data_contratual_entrega), duContrato = M.duDeData(contrato);
    const pico = Math.max(0, ...Object.keys(uso).filter(d => +d > duHoje).map(d => uso[d]));
    return { by, fim, dataFim: M.dataDeDu(fim), duContrato, atrasoContrato: fim - duContrato, multa: Math.max(0, fim - duContrato) * num(M.P.multa_atraso_dia_rs),
      limite, picoEfetivo: pico, deslocamentoNivelamento: fim - base.fim, base };
  }

  /* ---------- cenários de recuperação (26/11, J29) — premissas do D12 do grupo ----------
   * acoes: { A10: { he: 2, frente: false }, ... } · semDependencia: ["A16<A15"] (sucessora<predecessora)
   * Hora extra h (0 a 2 h/dia): as horas extras rendem 90% → produção diária × (8 + 0,9h) ÷ 8.
   *   Custo extra = Hh do trabalho restante × custo médio da equipe × [(8 + 1,6h) ÷ (8 + 0,9h) − 1] (adicional de 60%, tabela 01/05).
   * Segunda frente: equipe dobrada, cada frente perde 10% por interferência → produção × 1,8.
   *   Custo extra = 11,1% a mais de Hh (perda de 10%) + R$ 1.200 de mobilização por pessoa + R$ 12.000/mês de encarregado
   *   + equipamentos da atividade (tabela 07) duplicados pela diária contratada média do tipo (tabela 06) durante a nova duração.
   * Término pela previsaoNivelada (canteiro limitado a opt.limite, padrão 185). Benefícios contra o S0 (sem ações):
   *   multa evitada (R$/du da tabela 01) + ganho operacional (R$/du) + administração local (R$/mês ÷ 21 du) dos dias recuperados. */
  function cenario(M, D, cfg = {}, opt = {}) {
    const limite = opt.limite || num(M.P.efetivo_maximo_canteiro) || 185, base = opt.base || previsao(M, D), duHoje = M.duDeData(D);
    const s0 = opt.s0 || previsaoNivelada(M, D, { limite, base });
    const acoes = cfg.acoes || {}, semDep = {}; (cfg.semDependencia || []).forEach(k => { semDep[k] = true; });
    const adic = (num(M.P.adicional_hora_extra_pct) || 60) / 100, rendHE = 0.9, perdaFrente = 0.1, jornada = num(M.P.jornada_h_dia) || 8, hMax = num(M.P.limite_hora_extra_dia_h) || 2;
    const custoHora = {}; M.g("05_funcoes_mao_de_obra").forEach(r => { custoHora[r.funcao] = num(r.custo_hora_rs); });
    const diaria = {}, nDiaria = {}; M.g("06_equipamentos").forEach(r => { diaria[r.tipo_equipamento] = (diaria[r.tipo_equipamento] || 0) + num(r.diaria_contratada_rs); nDiaria[r.tipo_equipamento] = (nDiaria[r.tipo_equipamento] || 0) + 1; });
    const rec = {}; M.g("07_atividade_recursos").forEach(r => { (rec[r.id_atividade] ||= []).push(r); });
    const detalhe = {}, ajuste = (a, b) => {
      const ac = acoes[a.id]; if (!ac || !b || b.estado === "concluída") return null;
      const h = Math.max(0, Math.min(hMax, num(ac.he))), frente = !!ac.frente; if (!h && !frente) return null;
      const mo = (rec[a.id] || []).filter(r => r.tipo_recurso === "MAO_DE_OBRA"), n = mo.reduce((s, r) => s + num(r.quantidade), 0);
      const cMed = n ? mo.reduce((s, r) => s + num(r.quantidade) * (custoHora[r.codigo_recurso] || 0), 0) / n : 0;
      const resta = b.estado === "em andamento" ? Math.max(1, b.ef - duHoje) : a.dur;
      const fator = (frente ? 2 * (1 - perdaFrente) : 1) * (jornada + rendHE * h) / jornada, nova = Math.max(1, Math.ceil(resta / fator - 1e-9));
      const hh = n * jornada * resta, cHE = h ? hh * cMed * ((jornada + (1 + adic) * h) / (jornada + rendHE * h) - 1) : 0;
      const equipDia = (rec[a.id] || []).filter(r => r.tipo_recurso === "EQUIPAMENTO").reduce((s, r) => s + num(r.quantidade) * (nDiaria[r.codigo_recurso] ? diaria[r.codigo_recurso] / nDiaria[r.codigo_recurso] : 0), 0);
      const cFr = frente ? { perda: hh * cMed * (1 / (1 - perdaFrente) - 1), mobilizacao: 1200 * n, encarregado: 12000 * nova / 21, equipamentos: equipDia * nova } : null;
      detalhe[a.id] = { he: h, frente, duracaoAntes: resta, duracaoDepois: nova, equipe: n * (frente ? 2 : 1), custoHE: cHE, frenteCustos: cFr,
        custo: cHE + (cFr ? cFr.perda + cFr.mobilizacao + cFr.encarregado + cFr.equipamentos : 0) };
      return b.estado === "em andamento" ? { restante: nova, equipe: n * (frente ? 2 : 1) } : { duracao: nova, equipe: n * (frente ? 2 : 1) };
    };
    const N = previsaoNivelada(M, D, { limite, base, ajuste, semDependencia: semDep });
    const multaDia = num(M.P.multa_atraso_dia_rs), ganhoDia = num(M.P.ganho_operacional_dia_rs), admDia = num(M.P.administracao_local_orcada_mes_rs) / 21;
    const recuperados = s0.fim - N.fim, custoAdicional = Object.values(detalhe).reduce((s, d) => s + d.custo, 0);
    const multaEvitada = s0.multa - N.multa, ganho = Math.max(0, recuperados) * ganhoDia, adm = recuperados * admDia;
    return { nome: cfg.nome || "", fim: N.fim, dataFim: N.dataFim, atrasoContrato: N.atrasoContrato, multa: N.multa, recuperados, custoAdicional,
      multaEvitada, ganhoOperacional: ganho, admLocal: adm, saldo: multaEvitada + ganho + adm - custoAdicional, detalhe, nivelada: N, s0,
      premissas: { limite, adicional: adic, rendimentoHE: rendHE, perdaFrente, mobilizacao: 1200, encarregadoMes: 12000, multaDia, ganhoDia, admDia } };
  }

  /* ---------- PPC (Last Planner) ---------- */
  function ppc(M, D) {
    const rows = M.g("21_plano_semanal").filter(r => { const d = ymd(r.data_inicio_semana); return d && d <= D; });
    const sem = {}, causas = {}, enc = {}, atv = {};
    rows.forEach(r => {
      const s = r.semana, ok = num(r.concluido) === 1, w = (sem[s] ||= { semana: s, ini: ymd(r.data_inicio_semana), n: 0, ok: 0 });
      w.n++; if (ok) w.ok++;
      const e = (enc[r.encarregado || "—"] ||= { enc: r.encarregado || "—", n: 0, ok: 0 }); e.n++; if (ok) e.ok++;
      const a = (atv[r.id_atividade] ||= { id: r.id_atividade, n: 0, ok: 0 }); a.n++; if (ok) a.ok++;
      if (!ok) { const c = norm(r.causa_nao_cumprimento) || "SEM CAUSA"; causas[c] = (causas[c] || 0) + 1; }
    });
    const semanas = Object.values(sem).sort((a, b) => (a.semana < b.semana ? -1 : 1)).map(w => ({ ...w, ppc: w.ok / w.n }));
    let n = 0, ok = 0; semanas.forEach(w => { n += w.n; ok += w.ok; w.acum = ok + w.ok - w.ok; });
    let an = 0, aok = 0; semanas.forEach(w => { an += w.n; aok += w.ok; w.acum = aok / an; });
    const ult = semanas.slice(-4), un = soma(ult, "n"), uok = soma(ult, "ok");
    const par = Object.entries(causas).sort((a, b) => b[1] - a[1]), tot = soma(par, x => x[1]); let ac = 0;
    return { semanas, total: an, concluidos: aok, ppcAcum: div(aok, an), ppcUlt4: div(uok, un), meta: num(M.P.meta_ppc_pct) / 100 || 0.8,
      pareto: par.map(([causa, q]) => ({ causa, q, pct: q / tot, acum: (ac += q) / tot })),
      porEnc: Object.values(enc).map(e => ({ ...e, ppc: e.ok / e.n })).sort((a, b) => a.ppc - b.ppc),
      porAtv: Object.values(atv).map(e => ({ ...e, nome: (M.A[e.id] || {}).nome, ppc: e.ok / e.n })).sort((a, b) => a.ppc - b.ppc) };
  }

  /* ---------- RUP real × orçada ---------- */
  function rup(M, E, D) {
    const hh = {}; M.hhRows.forEach(r => { if (r.d <= D) hh[r.ida] = (hh[r.ida] || 0) + r.hn + r.he; });
    const lista = E.lista.filter(a => !a.fixa && a.q > 0 && hh[a.id]).map(a => {
      const real = hh[a.id] / a.q;
      return { id: a.id, nome: a.nome, enc: a.enc, un: a.un, hh: hh[a.id], q: a.q, real, orc: a.rup, desvio: real / a.rup, hhEquiv: a.q * a.rup };
    }).sort((x, y) => y.desvio - x.desvio);
    const enc = {}; lista.forEach(a => { const e = (enc[a.enc] ||= { enc: a.enc, hh: 0, hhEquiv: 0, n: 0 }); e.hh += a.hh; e.hhEquiv += a.hhEquiv; e.n++; });
    return { lista, porEnc: Object.values(enc).map(e => ({ ...e, desvio: e.hh / e.hhEquiv })).sort((a, b) => b.desvio - a.desvio) };
  }

  /* ---------- efetivo ---------- */
  function efetivo(M, D) {
    const dia = {}, fun = {};
    M.hhRows.forEach(r => {
      if (r.d > D) return; const x = (dia[r.d] ||= { d: r.d, prev: 0, pres: 0, hn: 0, he: 0 }); x.prev += r.prev; x.pres += r.pres; x.hn += r.hn; x.he += r.he;
      const f = (fun[r.f] ||= { f: r.f, prev: 0, pres: 0 }); f.prev += r.prev; f.pres += r.pres;
    });
    const dias = Object.values(dia).sort((a, b) => (a.d < b.d ? -1 : 1)), lim = num(M.P.efetivo_maximo_canteiro) || 185;
    const prev = soma(dias, "prev"), pres = soma(dias, "pres"), hn = soma(dias, "hn"), he = soma(dias, "he");
    const acima = dias.filter(x => x.pres > lim);
    return { dias, limite: lim, pico: dias.reduce((m, x) => Math.max(m, x.pres), 0), absenteismo: 1 - div(pres, prev), pctHE: div(he, hn + he), acima,
      porFuncao: Object.values(fun).map(f => ({ ...f, abs: 1 - f.pres / f.prev })).sort((a, b) => b.abs - a.abs) };
  }

  /* ---------- suprimentos ---------- */
  function compras(M, D, opt = {}) {
    const shift = opt.deslocamentoDu || 0, mat = {}; M.g("08_materiais").forEach(r => { mat[r.id_material] = r; });
    const forn = {}; M.g("10_fornecedores").forEach(r => { forn[r.id_fornecedor] = r; });
    // recebimentos lançados em 19_estoque_movimentos (ENTRADA) valem como entrega quando o pedido não traz data_entrega
    const entr = {}; M.g("19_estoque_movimentos").forEach(r => { const d = ymd(r.data); if (r.tipo_movimento !== "ENTRADA" || !r.id_pedido || !d) return;
      const o = (entr[r.id_pedido] ||= { d, q: 0 }); if (d < o.d) o.d = d; o.q += num(r.quantidade); });
    const pedidos = M.g("18_compras_pedidos").filter(r => ymd(r.data_requisicao) && ymd(r.data_requisicao) <= D).map(r => {
      const ent = ymd(r.data_entrega) || (entr[r.id_pedido] ? entr[r.id_pedido].d : null), entregue = !!(ent && ent <= D), prom = ymd(r.data_prometida), nec = ymd(r.data_necessidade_obra), ped = ymd(r.data_pedido);
      const atraso = prom ? (entregue ? diasEntre(prom, ent) : Math.max(0, diasEntre(prom, D))) : 0;
      const folga = opt.previsao && opt.previsao.by[r.id_atividade] ? opt.previsao.by[r.id_atividade].folga : (M.A[r.id_atividade] ? M.A[r.id_atividade].folga : null);
      return { id: r.id_pedido, mat: r.id_material, ida: r.id_atividade, forn: r.id_fornecedor, tipo: r.tipo_pedido, req: ymd(r.data_requisicao), ped, nec, prom, ent: entregue ? ent : null,
        entregue, atraso, noPrazo: entregue ? atraso <= 0 : null, leadReal: entregue && ped ? diasEntre(ped, ent) : null, reqPed: ped ? diasEntre(ymd(r.data_requisicao), ped) : null,
        expresso: num(r.frete_expresso) === 1, frete: num(r.frete_rs), valor: num(r.quantidade_pedida) * num(r.preco_unitario_rs), folga,
        rej: (r.quantidade_rejeitada_fvm !== "" && r.quantidade_rejeitada_fvm != null) ? num(r.quantidade_rejeitada_fvm) : (entr[r.id_pedido] ? Math.max(0, num(r.quantidade_pedida) - entr[r.id_pedido].q) : 0), qtd: num(r.quantidade_pedida),
        expressoSemNecessidade: num(r.frete_expresso) === 1 && folga != null && folga > 5 };
    });
    const abertos = pedidos.filter(p => !p.entregue), atrasados = abertos.filter(p => p.prom && p.prom < D);
    const f = {}; pedidos.forEach(p => { const o = (f[p.forn] ||= { forn: p.forn, nome: (forn[p.forn] || {}).nome_fornecedor, n: 0, ent: 0, noPrazo: 0, diasAtraso: 0, rej: 0, qtd: 0, reposicao: 0, expresso: 0, reqPed: 0 });
      o.n++; if (p.entregue) { o.ent++; if (p.noPrazo) o.noPrazo++; o.diasAtraso += Math.max(0, p.atraso); } o.rej += p.rej; o.qtd += p.qtd; if (p.tipo === "REPOSICAO") o.reposicao++; if (p.expresso) o.expresso++; o.reqPed += p.reqPed || 0; });
    const porForn = Object.values(f).map(o => ({ ...o, otd: div(o.noPrazo, o.ent), pctRej: div(o.rej, o.qtd), medReqPed: o.reqPed / o.n })).sort((a, b) => a.otd - b.otd);

    // data-limite de pedido: uso − lead time − margem (10 du para itens cujo fornecedor principal é F03)
    const principal = {}; { const c = {}; M.g("18_compras_pedidos").forEach(r => { ((c[r.id_material] ||= {})[r.id_fornecedor] = ((c[r.id_material] || {})[r.id_fornecedor] || 0) + 1); });
      Object.entries(c).forEach(([m, o]) => { principal[m] = Object.entries(o).sort((a, b) => b[1] - a[1])[0][0]; }); }
    const margemPadrao = opt.margemDu || 5, margemF03 = opt.margemF03Du || 10, janela = opt.alertaDu || 10;
    const emitidos = {}; M.g("18_compras_pedidos").forEach(r => { const k = r.id_atividade + "|" + r.id_material, d = ymd(r.data_pedido); if (d && (!emitidos[k] || d < emitidos[k])) emitidos[k] = d; });
    const duHoje = M.duDeData(D), limites = [];
    M.g("09_atividade_materiais").forEach(r => {
      const a = M.A[r.id_atividade], m = mat[r.id_material]; if (!a || !m) return;
      const q = M.cumQ(a.id, D); if (q > 0) return;                      // atividade já iniciada: material já foi necessário
      const lead = num(m.lead_time_du), margem = principal[r.id_material] === "F03" ? margemF03 : margemPadrao;
      const esDu = (opt.previsao ? opt.previsao.by[a.id].es : a.es) + shift, uso = M.dataDeDu(esDu), limDu = esDu - lead - margem, limite = M.dataDeDu(limDu), k = a.id + "|" + r.id_material;
      const emitido = emitidos[k] && emitidos[k] <= D ? emitidos[k] : null;
      let status = "OK", dias = limDu - duHoje;
      if (emitido) status = emitido > limite ? "EMITIDO FORA DO PRAZO" : "EMITIDO";
      else if (limDu < duHoje) status = "VENCIDO"; else if (dias <= janela) status = "ALERTA";
      limites.push({ ida: a.id, atividade: a.nome, mat: r.id_material, material: m.descricao, qtd: num(r.consumo_por_unidade) * a.qtd, un: m.unidade, lead, margem, uso, limite, emitido, status, dias, folga: opt.previsao ? opt.previsao.by[a.id].folga : a.folga });
    });
    const ord = { VENCIDO: 0, "EMITIDO FORA DO PRAZO": 1, ALERTA: 2, OK: 3, EMITIDO: 4 };
    limites.sort((a, b) => ord[a.status] - ord[b.status] || a.dias - b.dias);
    return { pedidos, abertos, atrasados, porForn, limites, otdGeral: div(pedidos.filter(p => p.entregue && p.noPrazo).length, pedidos.filter(p => p.entregue).length),
      expressos: pedidos.filter(p => p.expresso), expressosInuteis: pedidos.filter(p => p.expressoSemNecessidade), shift };
  }

  /* ---------- equipamentos de obra (disponibilidade, MTBF, MTTR) ---------- */
  function equipamentos(M, D) {
    const cad = {}; M.g("06_equipamentos").forEach(r => { cad[r.id_equipamento] = r; });
    const e = {};
    M.g("17_equipamentos_apontamento").forEach(r => {
      const d = ymd(r.data); if (!d || d > D) return;
      const o = (e[r.id_equipamento] ||= { id: r.id_equipamento, disp: 0, op: 0, corr: 0, prev: 0, oc: 0, falhas: 0, dias: 0, horim: 0, horimPrev: null, ult: "" });
      o.disp += num(r.horas_disponiveis); o.op += num(r.horas_operando); o.corr += num(r.horas_manutencao_corretiva); o.prev += num(r.horas_manutencao_preventiva);
      o.oc += num(r.horas_ociosas); o.falhas += num(r.numero_falhas); o.dias++;
      if (d >= o.ult) { o.ult = d; o.horim = num(r.horimetro); }
      if (num(r.horas_manutencao_preventiva) > 0 && (o.horimPrev == null || num(r.horimetro) > o.horimPrev)) o.horimPrev = num(r.horimetro);
    });
    return Object.values(e).map(o => {
      const c = cad[o.id] || {}, interv = num(c.intervalo_preventiva_h), diaria = num(c.diaria_contratada_rs);
      const desde = o.horim - (o.horimPrev != null ? o.horimPrev : (o.horim - o.op));
      return { ...o, tipo: c.tipo_equipamento, descricao: c.descricao, disponibilidade: 1 - (o.corr + o.prev) / o.disp, utilizacao: o.op / o.disp, ociosidade: o.oc / o.disp,
        mtbf: o.falhas ? o.op / o.falhas : Infinity, mttr: o.falhas ? o.corr / o.falhas : 0, intervalo: interv, desdePrev: desde,
        preventivaVencendo: interv > 0 && desde >= 0.9 * interv, preventivaVencida: interv > 0 && desde > interv, custoOcioso: o.oc * diaria / M.jornada };
    }).sort((a, b) => a.disponibilidade - b.disponibilidade);
  }

  /* ---------- operação do site atual (tabelas 26, 27, 28): OEE, MTBF, MTTR ---------- */
  function operacao(M, D) {
    const postos = M.g("26_processo_postos"), out = [];
    const ap = M.g("27_producao_apontamento").filter(r => ymd(r.data) && ymd(r.data) <= D);
    const os = M.g("28_manutencao_os").filter(r => ymd(r.data_abertura) && ymd(r.data_abertura) <= D);
    const jan = ap.length ? [ap.reduce((m, r) => (ymd(r.data) < m ? ymd(r.data) : m), "9999"), ap.reduce((m, r) => (ymd(r.data) > m ? ymd(r.data) : m), "0")] : null;
    postos.forEach(p => {
      const l = ap.filter(r => r.id_posto === p.id_posto); if (!l.length) return;
      const prog = soma(l, r => num(r.tempo_programado_min)), pl = soma(l, r => num(r.parada_planejada_min)), np = soma(l, r => num(r.parada_nao_planejada_min)), su = soma(l, r => num(r.setup_min));
      const prd = soma(l, r => num(r.quantidade_produzida)), ref = soma(l, r => num(r.quantidade_refugada)), dispon = prog - pl, oper = dispon - np - su;
      const ciclo = num(p.tempo_ciclo_padrao_s) / 60;
      const A = oper / dispon, Pf = Math.min(1, prd * ciclo / oper), Q = (prd - ref) / prd;
      const oc = os.filter(r => r.id_posto === p.id_posto && r.tipo_manutencao === "CORRETIVA" && jan && ymd(r.data_abertura) >= jan[0]);
      const ocAll = os.filter(r => r.id_posto === p.id_posto && r.tipo_manutencao === "CORRETIVA");
      const nCorr = oc.length, horasOper = oper / 60;
      out.push({ posto: p.id_posto, nome: p.nome_posto, A, P: Pf, Q, oee: A * Pf * Q, previsto: num(p.disponibilidade_prevista) * num(p.eficiencia_prevista) * num(p.qualidade_prevista),
        mtbf: nCorr ? horasOper / nCorr : Infinity, mttr: nCorr ? soma(oc, r => num(r.horas_parada)) / nCorr : 0, mttr12m: ocAll.length ? soma(ocAll, r => num(r.horas_parada)) / ocAll.length : 0,
        paradasNaoPlan: np / prog, setupPct: su / prog, corretivas: nCorr, dispTotal: A });
    });
    return { postos: out, janela: jan };
  }

  /* ---------- restrições (lookahead), qualidade, segurança ---------- */
  function restricoes(M, D, dias = 15) {
    // A mesma restrição pode aparecer mais de uma vez: o banco não edita, então uma atualização (ex.: boletim B8) entra como linha nova. Vale a última lançada.
    const ultima = {}; M.g("22_restricoes").forEach(r => { ultima[r.id_restricao] = r; });
    return Object.values(ultima).map(r => {
      const rem = ymd(r.data_remocao), nec = ymd(r.data_necessaria), aberta = !(rem && rem <= D) && r.status !== "REMOVIDA";
      return { id: r.id_restricao, ida: r.id_atividade, atividade: (M.A[r.id_atividade] || {}).nome, tipo: r.tipo_restricao, resp: r.responsavel, ident: ymd(r.data_identificacao), nec, status: r.status, aberta,
        vencida: aberta && nec && nec < D, proxima: aberta && nec && nec >= D && diasEntre(D, nec) <= dias, diasAtraso: aberta && nec ? diasEntre(nec, D) : 0 };
    }).filter(r => r.ident && r.ident <= D).sort((a, b) => (b.vencida - a.vencida) || b.diasAtraso - a.diasAtraso);
  }
  function qualidade(M, D) {
    const f = M.g("23_inspecoes_qualidade").filter(r => ymd(r.data) && ymd(r.data) <= D), seg = M.g("24_ocorrencias_seguranca").filter(r => ymd(r.data) && ymd(r.data) <= D);
    const rep = f.filter(r => r.resultado === "REPROVADO");
    return { inspecoes: f.length, reprovadas: rep.length, taxa: div(rep.length, f.length), itens: soma(f, r => num(r.itens_verificados)), itensRep: soma(f, r => num(r.itens_reprovados)),
      hhRetrabalho: soma(f, r => num(r.hh_retrabalho_estimado)), lista: f.slice().sort((a, b) => (ymd(b.data) < ymd(a.data) ? -1 : 1)),
      ocorrencias: seg.map(r => ({ id: r.id_ocorrencia, d: ymd(r.data), tipo: r.tipo, ida: r.id_atividade, funcao: r.funcao_envolvida, diasPerdidos: num(r.dias_perdidos), he: num(r.houve_hora_extra_no_dia) === 1, chuva: num(r.chuva_no_dia) === 1 })),
      acidentes: seg.filter(r => r.tipo !== "QUASE_ACIDENTE").length, diasPerdidos: soma(seg, r => num(r.dias_perdidos)) };
  }

  /* ---------- 3D: avanço por zona na data ---------- */
  function zonas(M, D, E) {
    E = E || evm(M, D); const z = M.g("13_layout_zonas").map(r => ({ id: r.id_zona, nome: r.nome_zona, tipo: r.tipo_zona, pai: r.id_zona_pai || null, x: num(r.x_m), y: num(r.y_m), w: num(r.largura_x_m), l: num(r.comprimento_y_m), h: num(r.altura_m) }));
    const filhos = id => z.filter(q => q.pai === id).map(q => q.id);
    const diretas = {}; E.lista.forEach(a => { if (a.zona) (diretas[a.zona] ||= []).push(a); });
    z.forEach(o => {
      const ids = [o.id, ...(o.tipo === "EDIFICACAO" ? filhos(o.id) : [])], l = ids.flatMap(i => diretas[i] || []);
      o.atividades = l.map(a => a.id); o.bac = soma(l, "bac"); o.av = o.bac ? soma(l, "va") / o.bac : null; o.plan = o.bac ? soma(l, "vp") / o.bac : null;
    });
    return z;
  }

  /* ---------- alertas consolidados ---------- */
  function alertas(M, D, opt = {}) {
    opt = { previsao: previsao(M, D), ...opt }; const E = evm(M, D), C = compras(M, D, opt), R = restricoes(M, D), Q = ppc(M, D), Ef = efetivo(M, D), Eq = equipamentos(M, D), out = [];
    const add = (nivel, area, texto) => out.push({ nivel, area, texto });
    if (isFinite(E.idp) && E.idp < 0.9) add("red", "Prazo", `IDP ${E.idp.toFixed(2)}: avanço físico abaixo do planejado.`);
    if (isFinite(E.idc) && E.idc < 0.95) add("red", "Custo", `IDC ${E.idc.toFixed(2)}: custo real acima do valor agregado.`);
    if (Q.semanas.length && Q.semanas[Q.semanas.length - 1].ppc < Q.meta) add("amber", "PPC", `PPC da última semana (${Q.semanas[Q.semanas.length - 1].semana}) em ${(100 * Q.semanas[Q.semanas.length - 1].ppc).toFixed(0)}%, meta ${(100 * Q.meta).toFixed(0)}%.`);
    C.atrasados.forEach(p => add("red", "Compras", `${p.id} (${p.mat}, ${p.forn}) prometido para ${p.prom}: ${p.atraso} dias de atraso, atividade ${p.ida}.`));
    C.limites.filter(l => l.status === "VENCIDO").forEach(l => add("red", "Data-limite", `${l.material} (${l.ida}): pedido deveria ter sido feito até ${l.limite}.`));
    C.limites.filter(l => l.status === "ALERTA").forEach(l => add("amber", "Data-limite", `${l.material} (${l.ida}): emitir pedido até ${l.limite} (${l.dias} du).`));
    C.expressosInuteis.forEach(p => add("amber", "Compras", `${p.id}: frete expresso com atividade ${p.ida} de folga ${p.folga} du (> 5).`));
    R.filter(r => r.vencida).forEach(r => add(r.status === "BLOQUEIA" ? "red" : "amber", "Restrição", `${r.id} (${r.tipo}, ${r.ida}): necessária em ${r.nec}, ${r.diasAtraso} dias de atraso.`));
    if (Ef.acima.length) add("red", "Efetivo", `${Ef.acima.length} dia(s) acima do limite de ${Ef.limite} pessoas (pico ${Ef.pico}).`);
    Eq.filter(e => e.preventivaVencida).forEach(e => add("red", "Equipamento", `${e.id}: preventiva vencida (${e.desdePrev.toFixed(0)} h desde a última, intervalo ${e.intervalo} h).`));
    Eq.filter(e => !e.preventivaVencida && e.preventivaVencendo).forEach(e => add("amber", "Equipamento", `${e.id}: preventiva em ${(e.intervalo - e.desdePrev).toFixed(0)} h.`));
    return out;
  }

  /* ---------- conferência com os números de controle ---------- */
  function conferir(M, D, controle) {
    const esp = controle[D]; if (!esp) return null;
    const mdo = M.hhRows.filter(r => r.d <= D);
    const got = { linhasMdo: mdo.length, hh: soma(mdo, r => r.hn + r.he), custo: soma(M.custos.filter(c => c.d <= D && c.cat !== "INDIRETO"), "v"),
      pedidos: M.g("18_compras_pedidos").filter(r => ymd(r.data_requisicao) && ymd(r.data_requisicao) <= D).length };
    return Object.keys(esp).map(k => ({ k, sistema: got[k], esperado: esp[k], ok: Math.abs(got[k] - esp[k]) < (k === "custo" ? 0.01 : 0.05) }));
  }


  /* R10: indicadores agregados por tipo de equipamento (soma das horas das unidades do tipo; Anexo D). */
  function equipamentosPorTipo(M, D) {
    const t = {}; equipamentos(M, D).forEach(e => { const o = (t[e.tipo] ||= { tipo: e.tipo, descricao: e.descricao, unidades: 0, dias: 0, disp: 0, op: 0, corr: 0, prev: 0, oc: 0, falhas: 0, custoOcioso: 0 });
      o.unidades++; o.dias += e.dias; o.disp += e.disp; o.op += e.op; o.corr += e.corr; o.prev += e.prev; o.oc += e.oc; o.falhas += e.falhas; o.custoOcioso += e.custoOcioso || 0; });
    return Object.values(t).map(o => ({ ...o, disponibilidade: 1 - (o.corr + o.prev) / o.disp, utilizacao: o.op / o.disp, ociosidade: o.oc / o.disp,
      mtbf: o.falhas ? o.op / o.falhas : Infinity, mttr: o.falhas ? o.corr / o.falhas : 0 })).sort((a, b) => a.disponibilidade - b.disponibilidade);
  }

  /* ---------- conferência com o caderno manuscrito (enunciado, seção 5) ----------
   * M1: rede só com as atividades da folha e só com as ligações entre elas; tudo o que vem antes já liberado no dia 0.
   *     Início cedo = 0 sem predecessora na sub-rede; TI: início >= término da predecessora + defasagem; II: início >= início da predecessora + defasagem.
   *     Término = início + duração (duração pela RUP, a mesma da linha de base). Volta a partir da maior data de término.
   * M3: OEE de um turno da tabela 27, pelo Anexo D. M4: valor agregado por fase em uma data (usa evm + porFase). */
  const M1_ATIVIDADES = ["A23", "A24", "A25", "A26", "A27", "A28", "A29", "A30", "A31", "A35", "A36"];
  function subrede(M, ids) {
    ids = ids || M1_ATIVIDADES; const dentro = new Set(ids);
    const pr = {}, su = {}; ids.forEach(i => { pr[i] = []; su[i] = []; });
    ids.forEach(s => (M.preds[s] || []).forEach(d => { if (dentro.has(d.p)) { pr[s].push(d); su[d.p].push(d); } }));
    const dur = id => M.A[id].dur, ES = {}, LS = {};
    const es = id => { if (ES[id] != null) return ES[id]; let v = 0; pr[id].forEach(d => { v = Math.max(v, d.tipo === "TI" ? es(d.p) + dur(d.p) + d.lag : es(d.p) + d.lag); }); return (ES[id] = v); };
    ids.forEach(es); const fim = Math.max(...ids.map(i => ES[i] + dur(i)));
    const ls = id => { if (LS[id] != null) return LS[id]; let v = fim - dur(id); su[id].forEach(d => { v = Math.min(v, d.tipo === "TI" ? ls(d.s) - d.lag - dur(id) : ls(d.s) - d.lag); }); return (LS[id] = v); };
    ids.forEach(ls);
    const lista = ids.map(id => ({ id, nome: M.A[id].nome, dur: dur(id), es: ES[id], ef: ES[id] + dur(id), ls: LS[id], lf: LS[id] + dur(id), folga: LS[id] - ES[id],
      preds: pr[id].map(d => d.p + " (" + d.tipo + (d.lag ? "+" + d.lag : "") + ")").join("; ") })).sort((a, b) => a.es - b.es || a.id.localeCompare(b.id));
    const criticas = lista.filter(a => a.folga === 0).sort((a, b) => a.es - b.es).map(a => a.id);
    return { lista, fim, criticas, quaseCriticas: lista.filter(a => a.folga > 0 && a.folga <= 5).map(a => a.id) };
  }
  function oeeTurno(M, posto, data, turno) {
    const r = M.g("27_producao_apontamento").find(x => x.id_posto === posto && ymd(x.data) === data && String(num(x.turno)) === String(turno));
    const p = M.g("26_processo_postos").find(x => x.id_posto === posto); if (!r || !p) return null;
    const prog = num(r.tempo_programado_min), pl = num(r.parada_planejada_min), np = num(r.parada_nao_planejada_min), su = num(r.setup_min);
    const prd = num(r.quantidade_produzida), ref = num(r.quantidade_refugada), ciclo = num(p.tempo_ciclo_padrao_s);
    const oper = prog - pl - np - su, A = oper / (prog - pl), E = (prd * ciclo / 60) / oper, Q = (prd - ref) / prd;
    return { posto, nome: p.nome_posto, data, turno, prog, pl, np, su, oper, prd, ref, ciclo, A, E, Q, oee: A * E * Q,
      maiorPerda: [["disponibilidade", A], ["eficiência", E], ["qualidade", Q]].sort((a, b) => a[1] - b[1])[0][0] };
  }

  root.PCP = { previsao, num, ymd, ms, diasEntre, addDias, norm, build, evm, curvaS, porFase, ppc, rup, efetivo, compras, equipamentos, operacao, restricoes, qualidade, zonas, alertas, conferir, subrede, oeeTurno, M1_ATIVIDADES, equipamentosPorTipo, previsaoNivelada, cenario };
  if (typeof module !== "undefined" && module.exports) module.exports = root.PCP;
})(typeof window !== "undefined" ? window : globalThis);

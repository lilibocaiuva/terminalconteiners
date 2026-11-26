/* Montagem do boletim diário (onda 3, item 3). Usa SOMENTE as funções do calc.js do site (window.PCP / globalThis.PCP): não reescreve fórmula.
 * Roda na Edge Function boletim-diario (Deno) e no Node (teste local). Sem IA: o texto é montado a partir dos números.
 */
(function (root) {
  "use strict";
  const br = (n, c = 0) => Number(n).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const somaDias = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

  // P = calc.js; T = tabelas (como o site carrega: valores em texto); hoje = AAAA-MM-DD; CONTROLE = config.js
  function montar(P, T, hoje, CONTROLE) {
    const M = P.build(T);
    // "dados até": último dia com RDO lançado (até hoje). O boletim de hoje fala dos dados que existem.
    const D = M.hhRows.map(r => r.d).filter(d => d <= hoje).sort().pop() || hoje;
    const PV = P.previsao(M, D);
    const C = P.compras(M, D, { margemDu: 5, margemF03Du: 10, alertaDu: 10, previsao: PV });
    const Q = P.ppc(M, D), Ef = P.efetivo(M, D), Eq = P.equipamentos(M, D);
    const lim7 = somaDias(D, 7);
    const vencidos = C.atrasados.map(p => ({ id: p.id, material: p.mat, fornecedor: p.forn, atividade: p.ida, prometido: p.prom, dias_atraso: p.atraso }));
    const porVencer = C.abertos.filter(p => p.prom && p.prom >= D && p.prom <= lim7).map(p => ({ id: p.id, material: p.mat, fornecedor: p.forn, atividade: p.ida, prometido: p.prom }));
    const sem = Q.semanas[Q.semanas.length - 1] || null;
    const ppc = sem ? { semana: sem.semana, ppc: sem.ppc, concluidos: sem.ok, pacotes: sem.n, meta: Q.meta } : null;
    const efetivo = { limite: Ef.limite, pico: Ef.pico, dias_acima: Ef.acima.map(x => ({ data: x.d, presentes: x.pres })) };
    const preventiva = Eq.filter(e => e.preventivaVencida).map(e => ({ id: e.id, horas_desde: Math.round(e.desdePrev), intervalo: e.intervalo }));
    const controles = Object.keys(CONTROLE || {}).filter(d => d <= D).map(d => ({ data: d, itens: P.conferir(M, d, CONTROLE) || [] }))
      .map(c => ({ ...c, ok: c.itens.every(i => i.ok) }));
    const naoBatem = controles.filter(c => !c.ok);
    const resumo = { hoje, dados_ate: D, pedidos_vencidos: vencidos, pedidos_por_vencer: porVencer, ppc, efetivo, preventiva_vencida: preventiva, controles,
      fonte: { pedidos: "tabela 18 (+19 entradas), prometido < dados_ate e sem entrega", ppc: "tabela 21, última semana", efetivo: "tabela 15, presentes por dia", preventiva: "tabelas 06, 17 e 28", controles: "config.js CONTROLE × calc.conferir" } };

    // texto em linguagem simples (conclusão primeiro)
    const prob = vencidos.length + (ppc && ppc.ppc < ppc.meta ? 1 : 0) + efetivo.dias_acima.length + preventiva.length + naoBatem.length;
    const L = [];
    L.push(`Boletim de ${dbr(hoje)} · dados lançados até ${dbr(D)}.`);
    L.push(prob ? `⚠️ ${prob} ponto(s) pedem atenção hoje.` : "✅ Nenhum ponto crítico hoje.");
    L.push(vencidos.length ? `📦 ${vencidos.length} pedido(s) de compra vencido(s), sem entrega: ${vencidos.slice(0, 5).map(p => `${p.id} (${p.material}, ${p.dias_atraso} dias)`).join(", ")}${vencidos.length > 5 ? "…" : ""}.` : "📦 Nenhum pedido de compra vencido.");
    L.push(porVencer.length ? `🗓️ ${porVencer.length} pedido(s) vencem nos próximos 7 dias: ${porVencer.slice(0, 5).map(p => `${p.id} em ${dbr(p.prometido)}`).join(", ")}.` : "🗓️ Nenhum pedido vence nos próximos 7 dias.");
    if (ppc) L.push(`📋 PPC da semana ${ppc.semana}: ${br(100 * ppc.ppc)}% (${ppc.concluidos} de ${ppc.pacotes} pacotes; meta ${br(100 * ppc.meta)}%)${ppc.ppc < ppc.meta ? " — abaixo da meta" : ""}.`);
    L.push(efetivo.dias_acima.length ? `👷 Efetivo acima de ${efetivo.limite} pessoas em ${efetivo.dias_acima.length} dia(s) (pico ${efetivo.pico}).` : `👷 Efetivo dentro do limite de ${efetivo.limite} pessoas (pico ${efetivo.pico}).`);
    L.push(preventiva.length ? `🔧 Preventiva vencida: ${preventiva.map(e => e.id).join(", ")}.` : "🔧 Nenhuma preventiva vencida.");
    L.push(naoBatem.length ? `🧮 Controles que não batem: ${naoBatem.map(c => `${dbr(c.data)} (${c.itens.filter(i => !i.ok).map(i => i.k).join(", ")})`).join("; ")}.` : "🧮 Controles do dossiê conferem.");
    return { data: hoje, dados_ate: D, resumo, texto: L.join("\n") };
  }
  root.BOLETIM = { montar };
  if (typeof module !== "undefined" && module.exports) module.exports = root.BOLETIM;
})(typeof window !== "undefined" ? window : globalThis);

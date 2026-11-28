/* Relatório gerencial (Parte 3) — 26/11/2026, J30.
 * Botão "Gerar relatório" no Dashboard: monta, na data escolhida, uma página para imprimir (A4 paisagem), conclusão primeiro.
 * TODOS os números saem do calc.js (aqui). A IA (Edge Function "copiloto", modo "relatorio") só redige o texto a partir deles,
 * citando "tabela, filtro". Se a IA estiver fora do ar, a página sai só com as tabelas.
 */
(function (root) {
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const br = (n, c = 2) => (isFinite(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }) : "–");
  const pct = (v, c = 0) => (isFinite(v) ? br(100 * v, c) + "%" : "–");
  const rs = v => (isFinite(v) ? "R$ " + Math.round(v).toLocaleString("pt-BR") : "–");
  const mil = v => (isFinite(v) ? "R$ " + br(v / 1e3, 0) + " mil" : "–");
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  let ctx = null;

  // ---------- números (todos com fonte) ----------
  function montar() {
    const { M, R, D, P } = ctx, E = R.E, PV = R.PV, F = R.F, Q = R.PPC, CO = R.CO, EF = R.EF, QU = R.QU, RUP = R.RUP;
    const PN = P.previsaoNivelada(M, D, { base: PV });
    const s0 = PN, cen = (root.CENARIOS ? root.CENARIOS.PADRAO() : []).map(c => ({ nome: c.nome, desc: c.desc, r: P.cenario(M, D, c, { base: PV, s0 }) }));
    const melhor = cen.filter(c => !/^S0/.test(c.nome)).sort((a, b) => b.r.saldo - a.r.saldo)[0];
    const tipos = P.equipamentosPorTipo(M, D), ocioso = tipos.reduce((s, t) => s + (t.custoOcioso || 0), 0);
    const custoHora = {}; M.g("05_funcoes_mao_de_obra").forEach(r => { custoHora[r.funcao] = P.num(r.custo_hora_rs); });
    const cMedio = Object.values(custoHora).reduce((s, v) => s + v, 0) / Math.max(1, Object.values(custoHora).length);
    const criticasAtras = PV.critica.map(id => E.lista.find(a => a.id === id)).filter(a => a && a.av < a.plan - 0.005);
    const piorFase = F.filter(f => f.cr > 0).map(f => ({ ...f, idc: f.va / f.cr })).sort((a, b) => a.idc - b.idc)[0];
    const piorRUP = RUP.lista[0], fretesInuteis = CO.expressosInuteis.reduce((s, p) => s + (p.frete || 0), 0);
    const fonteData = `filtro: até ${dbr(D)}`;
    const achados = [];
    if (criticasAtras.length) { const a = criticasAtras[0];
      achados.push({ tema: "Prazo", evidencia: `${a.id} ${a.nome}: ${pct(a.av)} executado × ${pct(a.plan)} previsto; é crítica (folga ≤ 0) e segura a entrega em ${dbr(PN.dataFim)}`, fonte: `tabelas 03, 04 e 16 (previsão nivelada), ${fonteData}`,
        causa: "Frente atrasada no caminho crítico; o atraso passa direto para a data de entrega.", impacto: `${PN.atrasoContrato} du sobre o contrato = ${rs(PN.multa)} de multa`, acao: melhor ? `Adotar ${melhor.nome} (${melhor.desc})` : "Acelerar a atividade crítica", dono: "Engenharia / planejamento da obra" }); }
    achados.push({ tema: "Custo", evidencia: `IDC geral ${br(E.idc)}${piorFase ? `; pior fase: ${piorFase.fase} (IDC ${br(piorFase.idc)})` : ""}`, fonte: `tabelas 12, 16 e 20, ${fonteData}`,
      causa: piorFase ? `Na fase ${piorFase.fase} o custo real (${rs(piorFase.cr)}) passou do valor agregado (${rs(piorFase.va)}).` : "Custo real acima do valor agregado.", impacto: `EAC ${rs(E.eac)} = ${rs(E.eac - E.bac)} acima do orçamento`, acao: "Revisar as apropriações da fase e renegociar os contratos com desvio", dono: "Controle de custos" });
    if (Q.pareto[0]) achados.push({ tema: "Planejamento (PPC)", evidencia: `PPC acumulado ${pct(Q.ppcAcum)} (meta ${pct(Q.meta)}); últimas 4 semanas ${pct(Q.ppcUlt4)}`, fonte: `tabela 21, semanas até ${dbr(D)}`,
      causa: `Causa mais frequente: ${Q.pareto[0].causa} (${Q.pareto[0].q} pacotes, ${pct(Q.pareto[0].pct)} das falhas).`, impacto: `${Q.total - Q.concluidos} pacotes não cumpridos`, acao: "Remover restrições na reunião semanal antes de comprometer o pacote", dono: "Coordenação do Last Planner" });
    if (piorRUP) { const hhExtra = Math.max(0, piorRUP.hh - piorRUP.hhEquiv);
      achados.push({ tema: "Produtividade", evidencia: `${piorRUP.id} ${piorRUP.nome}: RUP real ${br(piorRUP.real, 3)} × orçada ${br(piorRUP.orc, 3)} Hh/${piorRUP.un} (${br(piorRUP.desvio)}×)`, fonte: `tabelas 15 e 16, ${fonteData}`,
        causa: "Mais horas por unidade que o orçado (equipe, encarregado, clima ou falta de frente).", impacto: `${br(hhExtra, 0)} Hh a mais ≈ ${rs(hhExtra * cMedio)} (custo-hora médio da tabela 05)`, acao: "Acompanhamento diário da produção e ajuste da composição da equipe", dono: `Encarregado da ${piorRUP.id} (${piorRUP.enc})` }); }
    achados.push({ tema: "Suprimentos", evidencia: `OTD ${pct(CO.otdGeral)}; ${CO.atrasados.length} pedidos atrasados; pior fornecedor ${CO.porForn[0] ? `${CO.porForn[0].forn} ${CO.porForn[0].nome || ""} (OTD ${pct(CO.porForn[0].otd)})` : "–"}`, fonte: `tabelas 18 e 19, ${fonteData}`,
      causa: "Pedidos emitidos em cima da data de uso e fornecedores sem cumprir o prometido.", impacto: `${rs(fretesInuteis)} em fretes expressos sem necessidade (${CO.expressosInuteis.length} pedidos)`, acao: "Emitir pelos alertas de data-limite e cobrar o fornecedor com pior OTD", dono: "Suprimentos" });
    achados.push({ tema: "Equipamentos", evidencia: `Custo de máquina parada (horas ociosas × diária) de ${rs(ocioso)}`, fonte: `tabelas 06 e 17, ${fonteData}`,
      causa: "Equipamentos locados e disponíveis sem frente de trabalho.", impacto: `${rs(ocioso)} pagos sem produção`, acao: "Devolver ou realocar as unidades com maior ociosidade", dono: "Gestão de equipamentos" });
    achados.push({ tema: "Qualidade", evidencia: `${QU.reprovadas} de ${QU.inspecoes} FVS reprovadas (${pct(QU.taxa)}); ${br(QU.hhRetrabalho, 0)} Hh de retrabalho estimado`, fonte: `tabela 23, ${fonteData}`,
      causa: "Serviços entregues fora do padrão na primeira vez.", impacto: `≈ ${rs(QU.hhRetrabalho * cMedio)} de retrabalho`, acao: "Inspeção no início do serviço (primeiro lote) e treinamento da equipe", dono: "Qualidade" });
    achados.push({ tema: "Segurança", evidencia: `${QU.acidentes} acidente(s), ${QU.ocorrencias.length - QU.acidentes} quase-acidente(s), ${QU.diasPerdidos} dias perdidos`, fonte: `tabela 24, ${fonteData}`,
      causa: QU.ocorrencias.some(o => o.chuva) ? "Ocorrências concentradas em dias de chuva." : "Exposição a risco nas frentes de maior efetivo.", impacto: `${QU.diasPerdidos} dias de trabalho perdidos`, acao: "DDS reforçado e paralisação em chuva forte nas frentes de pavimento", dono: "Segurança do trabalho" });

    return { D, E, PV, PN, F, Q, CO, EF, QU, RUP, cen, melhor, tipos, ocioso, achados, criticasAtras,
      contrato: dbr(P.ymd(M.P.data_contratual_entrega)) };
  }

  // ---------- texto da IA (opcional) ----------
  async function textoIA(d) {
    if (!root.Store || !root.Store.client) return null;
    const dados = { data: dbr(d.D), prazo: { entrega_sem_nivelar: dbr(d.PV.dataFim), entrega_nivelada_185: dbr(d.PN.dataFim), atraso_du: d.PN.atrasoContrato, multa: rs(d.PN.multa), contrato: d.contrato, fonte: "tabelas 03, 04, 07 e 16 (previsão), filtro: data de status" },
      custo: { VP: rs(d.E.vp), VA: rs(d.E.va), CR: rs(d.E.cr), IDP: br(d.E.idp), IDC: br(d.E.idc), EAC: rs(d.E.eac), BAC: rs(d.E.bac), avanco_real: pct(d.E.avancoReal, 1), avanco_previsto: pct(d.E.avancoPlan, 1), fonte: "tabelas 12, 16 e 20, filtro: até a data" },
      ppc: { acumulado: pct(d.Q.ppcAcum), ultimas4: pct(d.Q.ppcUlt4), meta: pct(d.Q.meta), causas: d.Q.pareto.slice(0, 3).map(c => `${c.causa} ${c.q}`), fonte: "tabela 21, semanas até a data" },
      suprimentos: { otd: pct(d.CO.otdGeral), atrasados: d.CO.atrasados.length, fonte: "tabelas 18 e 19" }, efetivo: { pico: d.EF.pico, limite: d.EF.limite, absenteismo: pct(d.EF.absenteismo, 1), fonte: "tabela 15" },
      cenarios: d.cen.map(c => ({ nome: c.nome, entrega: dbr(c.r.dataFim), custo: rs(c.r.custoAdicional), saldo: rs(c.r.saldo), fonte: "cenario() com premissas do D12; tabelas 01, 05, 06 e 07" })),
      recomendado: d.melhor ? d.melhor.nome : null, achados: d.achados.map((a, i) => ({ n: i + 1, ...a })) };
    for (let tentativa = 1; tentativa <= 2; tentativa++) { // a IA às vezes devolve o JSON cortado: tenta mais uma vez antes de sair só com as tabelas
      try {
        const { data, error } = await root.Store.client.functions.invoke("copiloto", { body: { modo: "relatorio", pergunta: "relatório gerencial", resumo: JSON.stringify(dados) } });
        if (!error && data && data.relatorio) return data.relatorio;
      } catch (e) { /* tenta de novo */ }
    }
    return null;
  }

  // ---------- página ----------
  const tabela = (cab, linhas) => `<table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const fonte = t => `<p class="fonte">Fonte: ${esc(t)}</p>`;
  const para = (ia, k) => (ia && ia[k] ? `<p class="ia">${esc(ia[k])}</p>` : "");

  function pagina(d, ia) {
    const sec = ia && ia.secoes ? ia.secoes : {};
    const kpi = (t, v, s, cor) => `<div class="kpi" style="border-color:${cor}"><small>${t}</small><b>${v}</b><span>${s}</span></div>`;
    const verde = "#16a34a", amarelo = "#d97706", vermelho = "#dc2626";
    const pags = [];
    pags.push(`<h1>Terminal Baía Norte · Relatório ao comitê</h1><p class="sub">Lume Consultoria · Grupo 4 · data de status ${dbr(d.D)}</p>
      <div class="conclusao"><h2>Conclusão</h2>${`<p>Se nada mudar, a obra entrega em <b>${dbr(d.PN.dataFim)}</b>, <b>${d.PN.atrasoContrato} dias úteis</b> depois do contrato (${d.contrato}), com multa de <b>${rs(d.PN.multa)}</b>. Está ${pct(d.E.avancoReal)} pronta contra ${pct(d.E.avancoPlan)} planejados (IDP ${br(d.E.idp)}) e gasta R$ 1,00 para cada R$ ${br(d.E.idc)} de obra (IDC).</p>`}${ia && ia.conclusao ? `<p class="ia">${esc(ia.conclusao)}</p>` : ""}
      <h2>Recomendação</h2>${d.melhor ? `<p>Adotar <b>${esc(d.melhor.nome)}</b>: ${esc(d.melhor.desc)} Entrega em <b>${dbr(d.melhor.r.dataFim)}</b>, custo adicional de <b>${rs(d.melhor.r.custoAdicional)}</b> e saldo de <b>${rs(d.melhor.r.saldo)}</b>.</p>` : ""}${ia && ia.recomendacao ? `<p class="ia">${esc(ia.recomendacao)}</p>` : ""}</div>
      <div class="kpis">${kpi("Entrega prevista (nivelada)", dbr(d.PN.dataFim), `${d.PN.atrasoContrato > 0 ? "+" : ""}${d.PN.atrasoContrato} du sobre o contrato`, d.PN.atrasoContrato > 0 ? vermelho : verde)}${kpi("Avanço físico", pct(d.E.avancoReal, 1), `previsto ${pct(d.E.avancoPlan, 1)} · IDP ${br(d.E.idp)}`, d.E.idp >= 0.95 ? verde : vermelho)}${kpi("Custo", `IDC ${br(d.E.idc)}`, `EAC ${mil(d.E.eac)} (+${mil(d.E.eac - d.E.bac)})`, d.E.idc >= 0.98 ? verde : amarelo)}${kpi("PPC acumulado", pct(d.Q.ppcAcum), `meta ${pct(d.Q.meta)}`, d.Q.ppcAcum >= d.Q.meta ? verde : amarelo)}</div>
      ${fonte(`previsão nivelada a 185 pessoas (tabelas 03, 04, 07 e 16); valor agregado (tabelas 12, 16 e 20); PPC (tabela 21) — filtro: até ${dbr(d.D)}`)}`);
    pags.push(`<h2>Prazo</h2>${para(sec, "prazo")}${tabela(["Previsão", "Entrega", "Atraso sobre o contrato", "Multa"], [["Sem nivelar", dbr(d.PV.dataFim), `${d.PV.atrasoContrato} du`, rs(d.PV.multa)], ["Nivelada a 185 pessoas", dbr(d.PN.dataFim), `${d.PN.atrasoContrato} du`, rs(d.PN.multa)]])}
      <h3>Atividades críticas atrasadas</h3>${tabela(["Atividade", "Previsto", "Executado"], d.criticasAtras.map(a => [`${esc(a.id)} ${esc(a.nome)}`, pct(a.plan), pct(a.av)]))}${fonte(`tabelas 03, 04, 07 e 16; filtro: data de status ${dbr(d.D)}`)}
      <h2>Custo</h2>${para(sec, "custo")}${tabela(["Fase", "Orçamento", "VP", "VA", "CR", "IDP", "IDC"], d.F.map(f => [esc(f.fase), mil(f.bac), mil(f.vp), mil(f.va), mil(f.cr), f.vp ? br(f.va / f.vp) : "–", f.cr ? br(f.va / f.cr) : "–"]))}${fonte(`tabelas 12, 16 e 20; filtro: até ${dbr(d.D)}`)}`);
    pags.push(`<h2>Planejamento semanal (PPC)</h2>${para(sec, "ppc")}${tabela(["Semana", "Cumpridos", "PPC"], d.Q.semanas.slice(-6).map(w => [esc(w.semana), `${w.ok} de ${w.n}`, pct(w.ppc)]))}
      ${tabela(["Causa (Pareto)", "Pacotes", "% das falhas"], d.Q.pareto.slice(0, 5).map(c => [esc(c.causa), c.q, pct(c.pct)]))}${fonte(`tabela 21; filtro: semanas iniciadas até ${dbr(d.D)}`)}
      <h2>Produtividade (RUP real × orçada)</h2>${para(sec, "produtividade")}${tabela(["5 piores", "Desvio", "5 melhores", "Desvio"], [0, 1, 2, 3, 4].map(i => { const p = d.RUP.lista[i], m = d.RUP.lista[d.RUP.lista.length - 1 - i]; return [p ? `${esc(p.id)} ${esc(p.nome)}` : "", p ? br(p.desvio) + "×" : "", m ? `${esc(m.id)} ${esc(m.nome)}` : "", m ? br(m.desvio) + "×" : ""]; }))}${fonte(`tabelas 15 e 16; filtro: até ${dbr(d.D)}`)}`);
    pags.push(`<h2>Suprimentos</h2>${para(sec, "suprimentos")}${tabela(["Fornecedor", "Pedidos", "Entregues", "OTD", "Dias de atraso"], d.CO.porForn.slice(0, 6).map(f => [`${esc(f.forn)} ${esc(f.nome || "")}`, f.n, f.ent, pct(f.otd), br(f.diasAtraso, 0)]))}${fonte(`tabelas 18 e 19; filtro: até ${dbr(d.D)}`)}
      <h2>Equipamentos</h2>${para(sec, "equipamentos")}${tabela(["Tipo", "Unidades", "Disponibilidade", "Utilização", "Custo ocioso"], d.tipos.map(t => [esc(t.tipo + " · " + (t.descricao || "")), t.unidades, pct(1 - (t.corr + t.prev) / t.disp), pct(t.op / t.disp), rs(t.custoOcioso)]))}${fonte(`tabelas 06 e 17; filtro: até ${dbr(d.D)}`)}
      <h2>Qualidade e segurança</h2>${para(sec, "qualidade")}${tabela(["Indicador", "Valor"], [["FVS reprovadas", `${d.QU.reprovadas} de ${d.QU.inspecoes} (${pct(d.QU.taxa)})`], ["Retrabalho estimado", `${br(d.QU.hhRetrabalho, 0)} Hh`], ["Acidentes / quase-acidentes", `${d.QU.acidentes} / ${d.QU.ocorrencias.length - d.QU.acidentes}`], ["Dias perdidos", d.QU.diasPerdidos], ["Pico de efetivo", `${d.EF.pico} de ${d.EF.limite}`], ["Absenteísmo", pct(d.EF.absenteismo, 1)]])}${fonte(`tabelas 15, 23 e 24; filtro: até ${dbr(d.D)}`)}`);
    pags.push(`<h2>Decisão: cenários comparados</h2>${para(sec, "cenarios")}${tabela(["Cenário", "Entrega", "Atraso", "Multa", "Ganho oper. + adm. local", "Custo adicional", "Saldo"], d.cen.map(c => [`<b>${esc(c.nome)}</b><br><small>${esc(c.desc)}</small>`, dbr(c.r.dataFim), `${c.r.atrasoContrato} du`, rs(c.r.multa), rs(c.r.ganhoOperacional + c.r.admLocal), rs(c.r.custoAdicional), `<b>${rs(c.r.saldo)}</b>`]))}
      ${fonte("cenario() com as premissas do D12 (hora extra rende 90% e custa +60%; 2ª frente ×1,8 com mobilização, encarregado e equipamentos); término pela previsão nivelada a 185 pessoas; multa, ganho operacional e administração local da tabela 01")}`);
    const iaAch = ia && Array.isArray(ia.achados) ? ia.achados : [];
    pags.push(`<h2>Achados</h2>${tabela(["#", "Evidência (fonte)", "Causa", "Impacto", "Ação", "Dono"], d.achados.map((a, i) => [i + 1, `<b>${esc(a.tema)}:</b> ${esc(a.evidencia)}<br><small>${esc(a.fonte)}</small>${iaAch[i] ? `<p class="ia">${esc(iaAch[i].texto || iaAch[i])}</p>` : ""}`, esc(a.causa), `<b>${esc(a.impacto)}</b>`, esc(a.acao), esc(a.dono)]))}`);
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório ao comitê · ${dbr(d.D)}</title><style>
      @page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{font:12px/1.45 Arial,Helvetica,sans-serif;color:#111827;margin:0;background:#f3f4f6}
      .pag{background:#fff;width:273mm;min-height:186mm;margin:10mm auto;padding:10mm 12mm;box-shadow:0 2px 10px #0002;page-break-after:always}
      h1{font-size:22px;margin:0}h2{font-size:16px;margin:10px 0 6px;color:#1e3a8a}h3{font-size:13px;margin:8px 0 4px}.sub{color:#6b7280;margin:2px 0 10px}
      .conclusao{background:#eff6ff;border-left:6px solid #1d4ed8;padding:8px 14px;border-radius:6px;font-size:14px}
      .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.kpi{border-left:6px solid;padding:6px 10px;background:#f9fafb;border-radius:6px}.kpi b{display:block;font-size:18px}.kpi small,.kpi span{color:#4b5563}
      table{width:100%;border-collapse:collapse;margin:4px 0}th,td{border:1px solid #d1d5db;padding:4px 6px;text-align:left;vertical-align:top}th{background:#e5e7eb}
      .fonte{font-size:10px;color:#6b7280;margin:2px 0 8px}.ia{margin:4px 0 6px;color:#1f2937}.barra{position:sticky;top:0;background:#1e3a8a;color:#fff;padding:8px 14px;display:flex;gap:12px;align-items:center}
      .barra button{padding:6px 12px;border-radius:6px;border:0;cursor:pointer}@media print{body{background:#fff}.pag{box-shadow:none;margin:0;width:auto;min-height:auto}.barra{display:none}}
      </style></head><body><div class="barra"><b>Relatório ao comitê</b><span>${ia ? "Texto redigido pela IA a partir dos números do sistema" : "Texto automático indisponível: números do sistema, sem texto da IA"}</span><button onclick="print()">Imprimir / salvar PDF</button></div>${pags.map(p => `<div class="pag">${p}</div>`).join("")}</body></html>`;
  }

  async function gerar() {
    if (!ctx || !ctx.M) return;
    const win = root.open("", "_blank"); if (!win) { alert("O navegador bloqueou a janela do relatório. Permita pop-ups para este site."); return; }
    win.document.write("<p style='font:16px Arial;padding:20px'>Montando o relatório… A IA leva até um minuto para redigir o texto; os números já estão prontos.</p>");
    const d = montar(), ia = await textoIA(d);
    win.document.open(); win.document.write(pagina(d, ia)); win.document.close();
  }

  function atualizar(novo) {
    ctx = novo;
    const cab = document.querySelector("#section-dashboard .section-header");
    if (cab && !document.getElementById("btnRelatorio")) { const b = document.createElement("button"); b.id = "btnRelatorio"; b.className = "btn btn-primary"; b.innerHTML = '<i data-lucide="file-text"></i>Gerar relatório'; b.onclick = gerar; cab.appendChild(b); }
  }
  root.RELATORIO = { atualizar, montar, gerar, pagina, textoIA };
})(window);

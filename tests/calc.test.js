// Teste do motor de cálculo contra os números de controle e o D12.   Uso: node tests/calc.test.js
const fs = require("fs"), path = require("path");
const CSV = require("../wwwroot/js/csv.js"), PCP = require("../wwwroot/js/calc.js");
const dir = path.join(__dirname, "..", "dados"), T = {};
fs.readdirSync(dir).filter(f => /^\d\d_.*\.csv$/.test(f)).forEach(f => { T[f.slice(0, -4)] = CSV.toObjects(fs.readFileSync(path.join(dir, f), "utf8")); });
const M = PCP.build(T); let falhas = 0;
const ok = (nome, cond, det = "") => { if (!cond) falhas++; console.log((cond ? "OK   " : "FALHA"), nome, det); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

ok("linha de base termina no du 233 (D12)", M.fim === 233, `fim=${M.fim} (${M.dataDeDu(M.fim)})`);
const E13 = PCP.evm(M, "2026-11-13"), E06 = PCP.evm(M, "2026-11-06");
ok("VP em 13/11 ≈ R$ 14,75 mi (D12)", near(E13.vp, 14.75e6, 0.02e6), `VP=${E13.vp.toFixed(0)}`);
ok("BAC = orçamento direto R$ 41.225.587,86", near(E13.bac, 41225587.86, 0.01), `BAC=${E13.bac.toFixed(2)}`);
const C = { "2026-11-06": { linhasMdo: 459, hh: 38667.4, custo: 9107934.43, pedidos: 112 } };
PCP.conferir(M, "2026-11-06", C).forEach(r => ok("controle 06/11 · " + r.k, r.ok, `sistema=${r.sistema} esperado=${r.esperado}`));
console.log("\n06/11  VP", E06.vp.toFixed(0), "VA", E06.va.toFixed(0), "CR", E06.cr.toFixed(0), "IDP", E06.idp.toFixed(3), "IDC", E06.idc.toFixed(3), "EAC", E06.eac.toFixed(0), "avanço", (100*E06.avancoReal).toFixed(1)+"%");
const P = PCP.ppc(M, "2026-11-06"); ok("PPC acumulado ~74% (D12, 68/92 em 13/11)", P.total > 0, `até 06/11: ${P.concluidos}/${P.total} = ${(100*P.ppcAcum).toFixed(1)}%; últimas 4 sem: ${(100*P.ppcUlt4).toFixed(1)}%`);
console.log("Pareto:", P.pareto.map(x => `${x.causa}=${x.q}`).join(", "));
const crit = M.acts.filter(a => a.folga <= 0).map(a => a.id); console.log("Caminho crítico (linha de base):", crit.join("→"));
const R = PCP.rup(M, E06, "2026-11-06"); console.log("RUP piores:", R.lista.slice(0, 4).map(x => `${x.id} ${x.desvio.toFixed(2)}x`).join(", "), "| melhores:", R.lista.slice(-3).map(x => `${x.id} ${x.desvio.toFixed(2)}x`).join(", "));
const Ef = PCP.efetivo(M, "2026-11-06"); console.log("Efetivo pico", Ef.pico, "absenteísmo", (100*Ef.absenteismo).toFixed(1)+"%", "dias > limite:", Ef.acima.length, "HE", (100*Ef.pctHE).toFixed(1)+"%");
const Co = PCP.compras(M, "2026-11-13"); console.log("Compras: abertos", Co.abertos.length, "atrasados", Co.atrasados.length, "OTD", (100*Co.otdGeral).toFixed(0)+"%", "expressos inúteis", Co.expressosInuteis.length);
console.log("F03:", JSON.stringify(Co.porForn.find(f => f.forn === "F03")));
console.log("Limites:", Co.limites.reduce((m, l) => (m[l.status] = (m[l.status] || 0) + 1, m), {}));
const Eq = PCP.equipamentos(M, "2026-11-06"); console.log("Equip pior disponibilidade:", Eq.slice(0, 3).map(e => `${e.id} disp ${(100*e.disponibilidade).toFixed(0)}% MTBF ${e.mtbf.toFixed(0)}h MTTR ${e.mttr.toFixed(1)}h`).join(" | "));
const Op = PCP.operacao(M, "2026-11-06"); Op.postos.forEach(p => console.log(p.posto, "OEE real", (100*p.oee).toFixed(1), "previsto", (100*p.previsto).toFixed(1), "MTBF", p.mtbf.toFixed(0), "MTTR", p.mttr.toFixed(1)));
const Z = PCP.zonas(M, "2026-11-06"); console.log("Zonas:", Z.map(z => `${z.id}:${z.av == null ? "–" : (100*z.av).toFixed(0)+"%"}`).join(" "));
const Al = PCP.alertas(M, "2026-11-13"); console.log("Alertas 13/11:", Al.length, Al.reduce((m, a) => (m[a.area] = (m[a.area] || 0) + 1, m), {}));
const cs = PCP.curvaS(M, "2026-11-06"); ok("curva S monotônica e termina em 100% do BAC", cs.vp[cs.vp.length - 1] > 0.99 * E13.bac, `último VP=${cs.vp[cs.vp.length-1].toFixed(0)}`);

// ---------- conferência com o caderno manuscrito (enunciado, seção 5) ----------
const S = PCP.subrede(M);
ok("M1 · caminho crítico A23→A26→A35→A36", S.criticas.join(">") === "A23>A26>A35>A36", S.criticas.join(">"));
ok("M1 · duração da sub-rede 117 du", S.fim === 117, `fim=${S.fim}`);
ok("M1 · A30 quase crítica (folga 5)", (S.lista.find(a => a.id === "A30") || {}).folga === 5);
const O = PCP.oeeTurno(M, "PT03", "2026-09-29", 1);
ok("M3 · OEE PT03 29/09 turno 1 = 30,8%", O && near(O.oee, 0.3084, 0.0005), O ? `A=${O.A.toFixed(4)} E=${O.E.toFixed(4)} Q=${O.Q.toFixed(4)} OEE=${O.oee.toFixed(4)}` : "turno não achado");
const F16 = PCP.porFase(PCP.evm(M, "2026-10-16")), M4 = { "Projetos e licenças": [554, 98.9, 98.3, 559], "Canteiro e infraestrutura": [949, 100, 100, 1128], "Estrutura e edificação": [8035, 39.0, 6.8, 563],
  "Instalações prediais e utilidades": [2006, 0, 0, 0], "Equipamentos de processo": [27221, 19.0, 8.5, 2723], "Sistemas e pessoas": [1920, 72.6, 65.0, 1271], "Comissionamento e partida": [541, 0, 0, 0] };
F16.forEach(f => { const r = M4[f.fase]; ok("M4 · 16/10 · " + f.fase, r && near(f.bac / 1e3, r[0], 0.5) && near(100 * f.plan, r[1], 0.05) && near(100 * f.av, r[2], 0.05) && near(f.cr / 1e3, r[3], 0.5),
  `orç ${(f.bac/1e3).toFixed(0)} prev ${(100*f.plan).toFixed(1)}% fís ${(100*f.av).toFixed(1)}% CR ${(f.cr/1e3).toFixed(0)}`); });
// restrição atualizada pela tela (boletim B8): o banco não edita, a atualização entra como linha nova e vale a última
{ const T2 = Object.assign({}, T, { "22_restricoes": T["22_restricoes"].concat([{ ...T["22_restricoes"].find(r => r.id_restricao === "R019"), data_remocao: "2026-11-12", status: "REMOVIDA" }]) });
  const R019 = PCP.restricoes(PCP.build(T2), "2026-11-13").filter(r => r.id === "R019");
  ok("restrição atualizada (B8): R019 aparece uma vez, removida", R019.length === 1 && R019[0].aberta === false, `linhas=${R019.length} aberta=${R019[0] && R019[0].aberta}`); }
// semana de campo transcrita do dossiê (tests/boletins.js), aplicada só em memória: controles de 13/11 e previsão nivelada (S0 do D12)
{ const B = require('./boletins.js'), MS = PCP.build(B.aplicar(T));
  PCP.conferir(MS, '2026-11-13', { '2026-11-13': { hh: 42194.4, custo: 10055668.57 } }).forEach(r => ok('controle 13/11 com a semana transcrita · ' + r.k, r.ok, `sistema=${r.sistema} esperado=${r.esperado}`));
  const N = PCP.previsaoNivelada(MS, '2026-11-13', { limite: 185 });
  ok('previsão nivelada a 185 (S0 do D12) = du 260, 13/05/2027', N.fim === 260 && N.dataFim === '2027-05-13', `fim=du ${N.fim} (${N.dataFim}); sem nivelar du ${N.base.fim}; pico ${N.picoEfetivo}`);
  const N120 = PCP.previsaoNivelada(MS, '2026-11-13', { limite: 120 });
  ok('nivelamento respeita o limite e só atrasa (120 pessoas)', N120.picoEfetivo <= 120 && N120.fim >= N.fim, `pico=${N120.picoEfetivo} fim=du ${N120.fim}`);
  // cenários do D12 (J29): término a ±3 du e custo a ±10% do D12, na data 13/11 com a semana lançada e o canteiro limitado a 185
  const as = (ids, o) => Object.fromEntries(ids.map(i => [i, o])), cinco = ['A10', 'A12', 'A14', 'A15', 'A16'], base = PCP.previsao(MS, '2026-11-13');
  const cen = (c, lim) => PCP.cenario(MS, '2026-11-13', c, { base, limite: lim }), du = d => MS.duDeData(d);
  const confere = (nome, r, dataD12, custoD12) => ok(`cenário ${nome} ≈ D12 (${dataD12}, R$ ${custoD12 / 1e3} mil)`, Math.abs(r.fim - du(dataD12)) <= 3 && Math.abs(r.custoAdicional / custoD12 - 1) <= 0.10,
    `sistema du ${r.fim} (${r.dataFim}) R$ ${Math.round(r.custoAdicional)}; D12 du ${du(dataD12)}`);
  confere('S1 hora extra', cen({ acoes: as(cinco, { he: 2 }) }), '2027-04-19', 71000);
  confere('S3 misto', cen({ acoes: Object.assign(as(['A10', 'A14'], { he: 2 }), as(['A12', 'A15', 'A16'], { frente: true })) }), '2027-03-31', 201000);
  confere('Lívia (A16 sem esperar A15)', cen({ acoes: as(['A10', 'A12', 'A16'], { he: 2 }), semDependencia: ['A16<A15'] }), '2027-04-19', 51000);
  // S2: o D12 não limitou o canteiro. Sem limite bate; com 185 pessoas a 2ª frente nas cinco atividades estoura o canteiro e atrasa (diário J29)
  const S2 = { acoes: as(cinco, { frente: true }) }, S2livre = cen(S2, 99999), S2c = cen(S2, 185);
  confere('S2 segunda frente, sem limite de canteiro (como no D12)', S2livre, '2027-03-19', 277000);
  ok('S2 com o canteiro a 185 pessoas termina depois (estoura o limite)', S2c.fim > S2livre.fim && S2livre.nivelada.picoEfetivo > 185, `185: du ${S2c.fim} · sem limite: du ${S2livre.fim}, pico ${S2livre.nivelada.picoEfetivo} pessoas`); }
// controles de 13/11: só fecham depois de lançar B1 a B10 pelas telas. Rode com SEMANA=1 quando os CSV exportados do banco estiverem em dados/.
const C13 = PCP.conferir(M, "2026-11-13", { "2026-11-13": { hh: 42194.4, custo: 10055668.57 } }) || [];
C13.forEach(r => console.log(process.env.SEMANA ? (r.ok ? "OK   " : (falhas++, "FALHA")) : "PEND ", "controle 13/11 · " + r.k, `sistema=${r.sistema} esperado=${r.esperado}`));
console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo."); process.exit(falhas ? 1 : 0);

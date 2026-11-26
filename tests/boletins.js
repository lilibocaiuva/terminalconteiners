// Boletins da semana de campo (09 a 13/11/2026) transcritos do "G4 - Dossiê do grupo - Terminal Baía Norte.docx".
// Usados SÓ nos testes, em memória: nada vai para o banco. A semana real é digitada pela equipe pelas telas (R3).
// Contém o necessário para a previsão e os controles de 13/11: mão de obra (B2–B6), produção (B2–B6), custos (B9) e plano semanal (B1/B10).
const MO = [ // data, atividade, função, previsto, presente, Hh normais, Hh extras
  ["2026-11-09", "A09", "MON", 21, 21, 168, 21], ["2026-11-09", "A09", "SOL", 6, 5, 40, 5], ["2026-11-09", "A09", "SER", 6, 6, 48, 6],
  ["2026-11-09", "A23", "PED", 18, 15, 120, 0], ["2026-11-09", "A23", "SER", 22, 21, 168, 0], ["2026-11-09", "A23", "OPE", 9, 8, 64, 0],
  ["2026-11-10", "A09", "MON", 21, 21, 168, 21], ["2026-11-10", "A09", "SOL", 6, 6, 48, 6], ["2026-11-10", "A09", "SER", 6, 6, 48, 6],
  ["2026-11-10", "A23", "PED", 18, 18, 144, 0], ["2026-11-10", "A23", "SER", 22, 22, 176, 0], ["2026-11-10", "A23", "OPE", 9, 9, 72, 0],
  ["2026-11-11", "A09", "MON", 21, 18, 144, 18], ["2026-11-11", "A09", "SOL", 6, 6, 48, 6], ["2026-11-11", "A09", "SER", 6, 6, 48, 6],
  ["2026-11-11", "A23", "PED", 18, 18, 144, 0], ["2026-11-11", "A23", "SER", 22, 21, 168, 0], ["2026-11-11", "A23", "OPE", 9, 7, 56, 0],
  ["2026-11-12", "A09", "MON", 21, 20, 160, 20], ["2026-11-12", "A09", "SOL", 6, 6, 48, 6], ["2026-11-12", "A09", "SER", 6, 6, 48, 6],
  ["2026-11-12", "A14", "PED", 9, 8, 64, 0], ["2026-11-12", "A14", "SER", 6, 6, 48, 0],
  ["2026-11-12", "A23", "PED", 18, 18, 144, 0], ["2026-11-12", "A23", "SER", 22, 21, 168, 0], ["2026-11-12", "A23", "OPE", 9, 9, 72, 0],
  ["2026-11-13", "A09", "MON", 21, 20, 160, 20], ["2026-11-13", "A09", "SOL", 6, 6, 48, 6], ["2026-11-13", "A09", "SER", 6, 6, 48, 6],
  ["2026-11-13", "A14", "PED", 9, 9, 72, 0], ["2026-11-13", "A14", "SER", 6, 5, 40, 0],
  ["2026-11-13", "A23", "PED", 18, 17, 136, 0], ["2026-11-13", "A23", "SER", 22, 22, 176, 0], ["2026-11-13", "A23", "OPE", 9, 8, 64, 0]
];
const PROD = [ // data, atividade, quantidade, ocorrência, Hh chuva, Hh equipamento, observação
  ["2026-11-09", "A09", 8.85, "", 0, 0, "Hora extra autorizada"], ["2026-11-09", "A23", 589.4, "", 0, 0, ""],
  ["2026-11-10", "A09", 3.82, "CHUVA", 148.5, 0, "Hora extra autorizada"], ["2026-11-10", "A23", 281.8, "CHUVA", 196.0, 29.4, ""],
  ["2026-11-11", "A09", 7.24, "", 0, 0, "Hora extra autorizada"], ["2026-11-11", "A23", 642.9, "", 0, 36.8, ""],
  ["2026-11-12", "A09", 8.54, "", 0, 0, "Hora extra autorizada"], ["2026-11-12", "A14", 45.1, "", 0, 0, ""], ["2026-11-12", "A23", 660.7, "", 0, 0, ""],
  ["2026-11-13", "A05", 3.85, "", 0, 0, "Avanço semanal informado pela contratada (%)"], ["2026-11-13", "A09", 6.49, "CHUVA", 57.6, 0, "Hora extra autorizada"],
  ["2026-11-13", "A14", 35.1, "CHUVA", 22.4, 0, ""], ["2026-11-13", "A23", 529.7, "CHUVA", 75.2, 0, ""]
];
const CUSTOS = [ // lançamento, EAP, atividade, categoria, valor, documento
  ["L00338", "1.3.2", "A10", "EQUIPAMENTO", 2452.92, "MOB-MUN-01-261112"], ["L00339", "1.3.1", "A09", "EQUIPAMENTO", 953.00, "MOB-PTA-03-261112"],
  ["L00340", "1.3.1", "A09", "EQUIPAMENTO", 1010.33, "MOB-PTA-04-261112"], ["L00341", "1.1.5", "A05", "SUBCONTRATO", 1562.56, "MED-A05-2026-S46"],
  ["L00342", "1.3.1", "A09", "SUBCONTRATO", 47273.23, "MED-A09-2026-S46"], ["L00343", "1.3.6", "A14", "MAO_DE_OBRA", 5300.00, "FOLHA-2026-S46"],
  ["L00344", "1.5.1", "A23", "MAO_DE_OBRA", 44580.00, "FOLHA-2026-S46"], ["L00345", "1.3.1", "A09", "MATERIAL", 517403.39, "RM-A09-EMT-2026-S46"],
  ["L00346", "1.5.1", "A23", "MATERIAL", 190733.43, "RM-A23-CCR-2026-S46"], ["L00347", "1.5.1", "A23", "MATERIAL", 80852.39, "RM-A23-BRI-2026-S46"],
  ["L00348", "1.3.6", "A14", "MATERIAL", 4067.00, "RM-A14-BLO-2026-S46"], ["L00349", "1.3.6", "A14", "MATERIAL", 952.44, "RM-A14-ARG-2026-S46"],
  ["L00350", "1.3.2", "A10", "EQUIPAMENTO", 1962.34, "LOC-MUN-01-2026-S46"], ["L00351", "1.5.1", "A23", "EQUIPAMENTO", 3396.00, "LOC-CAM-01-2026-S46"],
  ["L00352", "1.5.1", "A23", "EQUIPAMENTO", 3652.45, "LOC-CAM-02-2026-S46"], ["L00353", "1.5.1", "A23", "EQUIPAMENTO", 3385.65, "LOC-CAM-03-2026-S46"],
  ["L00354", "1.5.1", "A23", "EQUIPAMENTO", 3504.50, "LOC-ROL-01-2026-S46"], ["L00355", "1.5.1", "A23", "EQUIPAMENTO", 3629.55, "LOC-ROL-02-2026-S46"],
  ["L00356", "1.5.1", "A23", "EQUIPAMENTO", 4060.35, "LOC-RET-01-2026-S46"], ["L00357", "1.3.1", "A09", "EQUIPAMENTO", 21426.60, "LOC-GUI-01-2026-S46"],
  ["L00358", "1.3.1", "A09", "EQUIPAMENTO", 1939.85, "LOC-PTA-01-2026-S46"], ["L00359", "1.3.1", "A09", "EQUIPAMENTO", 2065.50, "LOC-PTA-02-2026-S46"],
  ["L00360", "1.3.1", "A09", "EQUIPAMENTO", 762.40, "LOC-PTA-03-2026-S46"], ["L00361", "1.3.1", "A09", "EQUIPAMENTO", 808.26, "LOC-PTA-04-2026-S46"],
  ["L00362", "1.9", "", "INDIRETO", 50684.72, "ADM-2026-S46"]
];
const PLANO = [ // pacote, atividade, encarregado, unidade, meta, realizado (soma dos RDOs), concluído, causa
  ["PK0088", "A05", "Coordenação do projeto", "%", 3.58, 3.85, 1, ""], ["PK0089", "A09", "Elza Barros", "t", 32.9, 34.94, 1, ""],
  ["PK0090", "A11", "Elza Barros", "m²", 472.7, 0, 0, "SERVICO_ANTERIOR"], ["PK0091", "A13", "Nilton Sena", "m²", 848.5, 0, 0, "SERVICO_ANTERIOR"],
  ["PK0092", "A14", "Reginaldo Cruz", "m²", 201.0, 80.2, 0, "CHUVA"], ["PK0093", "A23", "Amaro Sodré", "m²", 2644, 2704.5, 1, ""]
];
const s = v => String(v);
function aplicar(T) { // devolve uma cópia de T com a semana de campo acrescentada (tudo como texto, igual ao CSV)
  const U = Object.assign({}, T);
  U["15_rdo_mao_de_obra"] = T["15_rdo_mao_de_obra"].concat(MO.map(([data, id_atividade, funcao, a, b, hn, he]) => ({ data, id_atividade, funcao, efetivo_previsto: s(a), efetivo_presente: s(b), horas_normais: s(hn), horas_extras: s(he) })));
  U["16_rdo_producao"] = T["16_rdo_producao"].concat(PROD.map(([data, id_atividade, q, oc, ch, eq, obs]) => ({ data, id_atividade, quantidade_executada: s(q), ocorrencia: oc, horas_perdidas_chuva: s(ch), horas_perdidas_equipamento: s(eq), horas_paradas_material: "0", hh_retrabalho: "0", observacao: obs })));
  U["20_custos_apropriados"] = T["20_custos_apropriados"].concat(CUSTOS.map(([id_lancamento, codigo_eap, id_atividade, categoria, v, documento]) => ({ id_lancamento, data: "2026-11-13", codigo_eap, id_atividade, categoria, valor_rs: s(v), documento, fornecedor: "", descricao: "" })));
  U["21_plano_semanal"] = T["21_plano_semanal"].concat(PLANO.map(([id_pacote, id_atividade, encarregado, unidade, meta, real, ok, causa]) => ({ id_pacote, semana: "2026-S46", data_inicio_semana: "2026-11-09", id_atividade, encarregado, unidade, meta_quantidade: s(meta), quantidade_realizada: s(real), concluido: s(ok), causa_nao_cumprimento: causa })));
  return U;
}
module.exports = { aplicar, MO, PROD, CUSTOS, PLANO };

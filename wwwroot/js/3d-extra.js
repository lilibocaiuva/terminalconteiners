/* Camadas extras do Modelo 3D (25/11/2026), chamadas no fim do atualizar3D() da Lígia:
 *  1) zona em VERMELHO quando tem atividade crítica atrasada na data (crítica = folga ≤ 0 na previsão da rede; atrasada = real < previsto);
 *  2) equipamentos do dia na cena (tabela 17): uma peça por equipamento apontado, na zona da atividade em que trabalhou.
 * Arquivo próprio, para não mexer no código do 3D existente. Não grava nada.
 */
(function (root) {
  "use strict";
  const VERMELHO = [0.86, 0.08, 0.08];
  const COR_EQ = { operando: 0xfacc15, parado: 0x94a3b8, manutencao: 0xf97316 };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");

  function aplicar(th, M, P, data, E) {
    if (!th || !root.THREE) return { html: "" };
    const THREE = root.THREE, Z = P.zonas(M, data, E), PV = P.previsao(M, data), criticas = new Set(PV.critica || []);
    const porId = {}; E.lista.forEach(a => { porId[a.id] = a; });

    // 1) zonas com atividade crítica atrasada
    const zonasCriticas = [];
    Z.forEach(z => {
      const m = th.meshes[z.id]; if (!m) return;
      if (m.userData.edif) m.material.opacity = 0.28; // volta ao normal; só fica opaca se estiver crítica atrasada
      if (!z.atividades || !z.atividades.length) return;
      const atrasadas = z.atividades.filter(id => criticas.has(id) && porId[id] && porId[id].av < porId[id].plan - 0.005);
      if (atrasadas.length) { m.material.color.setRGB(...VERMELHO); if (m.userData.edif) m.material.opacity = 0.6; zonasCriticas.push({ id: z.id, nome: z.nome, ativs: atrasadas }); }
      if (th.info && th.info[z.id]) th.info[z.id].criticasAtrasadas = atrasadas;
    });
    // Zonas filhas sem atividade própria (ex.: DES, OVA e ACS dentro do GALPAO) ficam por cima da mãe: acompanham o vermelho dela.
    const idsCriticos = new Set(zonasCriticas.map(z => z.id));
    // O clique e a dica nessas filhas mostram as atividades da zona mãe (é ela que está crítica).
    Z.forEach(z => { const m = th.meshes[z.id]; if (m && z.pai && idsCriticos.has(z.pai) && !(z.atividades || []).length) {
      m.material.color.setRGB(...VERMELHO); if (th.info && th.info[z.pai]) th.info[z.id] = th.info[z.pai]; } });

    // 2) equipamentos do dia (último dia com apontamento até a data, dentro da mesma semana)
    (th.equip || []).forEach(o => th.scene.remove(o)); th.equip = [];
    const ap = M.g("17_equipamentos_apontamento"), dias = [...new Set(ap.map(r => P.ymd(r.data)).filter(d => d && d <= data))].sort();
    const dia = dias.length && P.diasEntre(dias[dias.length - 1], data) <= 7 ? dias[dias.length - 1] : null;
    const cad = {}; M.g("06_equipamentos").forEach(r => { cad[r.id_equipamento] = r; });
    const lista = dia ? ap.filter(r => P.ymd(r.data) === dia) : [];
    const ocup = {}; // quantas peças já foram postas em cada zona (para não empilhar no mesmo ponto)
    const zonaDe = r => { const a = M.A[r.id_atividade]; return (a && a.zona && th.meshes[a.zona]) ? a.zona : "CANTEIRO"; };
    lista.forEach(r => {
      const zid = zonaDe(r), zm = th.meshes[zid]; if (!zm) return;
      const g = zm.geometry.parameters, i = (ocup[zid] = (ocup[zid] || 0) + 1) - 1, por = Math.max(1, Math.floor(g.width / 10));
      const op = P.num(r.horas_operando), man = P.num(r.horas_manutencao_corretiva) + P.num(r.horas_manutencao_preventiva);
      const estado = man > 0 ? "manutencao" : op > 0 ? "operando" : "parado";
      const peca = new THREE.Mesh(new THREE.BoxGeometry(5, 3.5, 7), new THREE.MeshLambertMaterial({ color: COR_EQ[estado] }));
      peca.position.set(zm.position.x - g.width / 2 + 6 + (i % por) * 10, 2, zm.position.z - g.depth / 2 + 6 + Math.floor(i / por) * 10);
      th.scene.add(peca); th.equip.push(peca);
      r._zona3d = zid; r._estado3d = estado;
    });

    const html = `<div style="margin-top:10px"><b>Atividade crítica atrasada</b> (zona em vermelho): ` +
      (zonasCriticas.length ? zonasCriticas.map(z => `<span class="chip red" style="margin:2px">${esc(z.id)}: ${z.ativs.map(esc).join(", ")}</span>`).join("") : "nenhuma nesta data") + `</div>` +
      `<div style="margin-top:8px"><b>Equipamentos do dia</b> ${dia ? `(${dbr(dia)}, tabela 17)` : ""}: ` +
      (lista.length ? lista.map(r => `<span class="chip ${r._estado3d === "operando" ? "amber" : r._estado3d === "manutencao" ? "red" : "blue"}" style="margin:2px" title="${esc((cad[r.id_equipamento] || {}).descricao || "")}">${esc(r.id_equipamento)} → ${esc(r._zona3d)} · ${esc(r.horas_operando)} h</span>`).join("") : "nenhum apontamento nesta semana") +
      `</div><p class="section-sub" style="margin-top:6px">Peças: amarelo = operando, laranja = em manutenção, cinza = parado. Equipamento sem atividade vai para o canteiro.</p>`;
    return { html, zonasCriticas, dia, equipamentos: lista.length };
  }

  root.EXTRA3D = { aplicar };
})(window);

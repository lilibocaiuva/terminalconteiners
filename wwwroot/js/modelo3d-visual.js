/* Obra em 3D — versão visual (rodada 1, 29/11/2026). Só entra com RECURSOS.visual3D = true em config.js.
 * Parte do js/modelo3d.js, que continua intacto e volta a valer com a chave desligada (ou com ?recursos=0).
 * Mesmo significado do original: cor = situação, altura ou preenchimento = avanço real, contorno = previsto, clique = atividades.
 * A base abaixo reproduz o original e abre "ganchos" (EXT); cada item da rodada é um bloco no fim do arquivo:
 * 1 câmera e vistas · 2 sombras, céu e névoa · 3 animação suave · 4 zonas planas por preenchimento · 5 contêineres · 6 rótulos e barra lateral · 7 tour.
 * Lê os mesmos cálculos do calc.js (P.zonas, P.evm, P.previsao); não grava nada.
 */
(function (root) {
  "use strict";
  // atalho só do 3D, sem editar arquivo: ?3d=0 volta ao 3D anterior, ?3d=1 traz este de volta (fica guardado neste navegador)
  try { const q = new URLSearchParams(location.search).get("3d"); if (q === "0" || q === "1") localStorage.setItem("pcp_3d", q); if (localStorage.getItem("pcp_3d") === "0" && root.RECURSOS) root.RECURSOS.visual3D = false; } catch (e) { /* sem storage: vale config.js */ }
  if (!(root.RECURSOS && root.RECURSOS.visual3D) || !root.MODELO3D) return;
  const SIT = root.MODELO3D.SIT, CER = document.documentElement.classList.contains("cer");
  // visual Cerâmica: o mesmo semáforo, em tons sóbrios (mesmos tokens do resto do sistema)
  if (CER) Object.entries({ critica: "#b42318", atrasada: "#c9872b", andamento: "#4a6a8a", naoComecou: "#a7adb5", pronta: "#2f7d4f", semObra: "#c3c7cc" }).forEach(([k, c]) => {
    SIT[k].css = c; SIT[k].cor = parseInt(c.slice(1), 16); SIT[k].icone = `<span class="sit-dot" style="background:${c}"></span>`; });
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = v => (v == null || !isFinite(v) ? "–" : Math.round(100 * v) + "%");
  const dbr = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "–");
  const FOLGA_RITMO = 0.05;

  // Ganchos: init (uma vez, antes do 1º quadro), frame (antes de desenhar), depois (após posicionar etiquetas),
  // update (fim de cada atualização), sel (seleção de área), interacao (usuário mexeu na câmera), resize.
  const EXT = { init: [], frame: [], depois: [], update: [], sel: [], interacao: [], resize: [] };
  // H.anima: troca de valor de escala/posição. Na base é imediata; o item 3 troca por uma transição suave.
  const H = { anima: (obj, eixo, v, prop) => { obj[prop || "scale"][eixo] = v; } };
  let th = null, play = null;

  function estilos() {
    if ($("#m3css")) return;
    const s = document.createElement("style"); s.id = "m3css";
    s.textContent = `
      .m3-resumo{font-size:1.05rem;line-height:1.55;margin-bottom:12px}
      .m3-resumo b{font-size:1.15rem}
      .m3-geral{position:relative;height:22px;border-radius:11px;background:rgba(148,163,184,.25);overflow:hidden;margin:8px 0 4px}
      .m3-geral i{position:absolute;left:0;top:0;bottom:0;border-radius:11px;transition:width .4s}
      .m3-geral em{position:absolute;top:-3px;bottom:-3px;width:3px;background:#fff;box-shadow:0 0 0 1px #0006}
      .m3-legenda{display:flex;flex-wrap:wrap;gap:8px 16px;margin:10px 0 12px;font-size:.92rem}
      .m3-legenda span{display:inline-flex;align-items:center;gap:6px}
      .m3-legenda i{width:16px;height:16px;border-radius:4px;display:inline-block}
      .m3-wrap{display:flex;gap:12px;align-items:stretch}
      #cv3{flex:1;min-width:0;height:560px;position:relative;border-radius:14px;overflow:hidden;background:linear-gradient(180deg,#0b1726 0%,#16283f 55%,#1d3550 100%)}
      #m3Lista{width:320px;max-height:560px;overflow:auto;display:flex;flex-direction:column;gap:6px}
      .m3-item{padding:8px 10px;border-radius:10px;cursor:pointer;border:1px solid rgba(148,163,184,.25);background:rgba(148,163,184,.08);transition:background .2s}
      .m3-item:hover,.m3-item.sel{background:rgba(59,130,246,.18);border-color:#3b82f6}
      .m3-item .t{display:flex;justify-content:space-between;gap:8px;font-weight:600;font-size:.92rem}
      .m3-item .b{position:relative;height:12px;border-radius:6px;background:rgba(148,163,184,.25);margin:6px 0 4px;overflow:hidden}
      .m3-item .b i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;transition:width .4s}
      .m3-item .b em{position:absolute;top:0;bottom:0;width:2px;background:#fff}
      .m3-item small{opacity:.8}
      .m3-rot{position:absolute;transform:translate(-50%,-100%);pointer-events:none;white-space:nowrap;font-size:12px;font-weight:600;color:#fff;
        background:rgba(8,13,20,.72);border-left:4px solid #888;padding:3px 7px;border-radius:6px;z-index:2}
      .m3-controles{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px}
      .m3-controles input{flex:1;min-width:200px}
      .m3-dica{font-size:.85rem;opacity:.75;margin-top:6px}
      @media(max-width:900px){.m3-wrap{flex-direction:column}#m3Lista{width:auto;max-height:none}#cv3{height:420px}}`;
    document.head.appendChild(s);
  }

  function situacao(z, criticas, porId) {
    if (z.av == null) return "semObra";
    const atrasadasCriticas = (z.atividades || []).filter(id => criticas.has(id) && porId[id] && porId[id].av < porId[id].plan - 0.005);
    z.criticasAtrasadas = atrasadasCriticas;
    if (z.av >= 0.995) return "pronta";
    if (atrasadasCriticas.length) return "critica";
    if (z.av < z.plan - FOLGA_RITMO) return "atrasada";
    if (z.av <= 0.005 && z.plan <= 0.005) return "naoComecou";
    return "andamento";
  }

  function iniciar(ctx) {
    const box = $("#cv3");
    if (!root.THREE) { $("#msg3").textContent = "Biblioteca 3D não carregou (sem internet?). Recarregue a página."; return false; }
    if (th) return true;
    estilos();
    const THREE = root.THREE, { M, P } = ctx, Z = M.g("13_layout_zonas"), ter = Z.find(z => z.id_zona === "TERRENO") || { largura_x_m: 190.9, comprimento_y_m: 472 };
    const TW = P.num(ter.largura_x_m), TL = P.num(ter.comprimento_y_m), w = box.clientWidth || 900, h = box.clientHeight || 560;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, w / h, 1, 6000), ren = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    ren.setPixelRatio(Math.min(2, root.devicePixelRatio || 1)); ren.setSize(w, h); box.appendChild(ren.domElement);
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85); scene.add(hemi);
    const sol = new THREE.DirectionalLight(0xffffff, 0.75); sol.position.set(-220, 520, 260); scene.add(sol);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(TW, TL), new THREE.MeshLambertMaterial({ color: 0x3f5266 })); chao.rotation.x = -Math.PI / 2; chao.position.set(TW / 2, -0.06, -TL / 2); scene.add(chao);
    const borda = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(TW, TL)), new THREE.LineBasicMaterial({ color: 0x94a3b8 })); borda.rotation.x = -Math.PI / 2; borda.position.copy(chao.position); scene.add(borda);
    const grade = new THREE.GridHelper(Math.max(TW, TL) * 1.6, Math.round(Math.max(TW, TL) * 1.6 / 20), 0x2a3b52, 0x22324a); grade.position.set(TW / 2, -0.1, -TL / 2); scene.add(grade);

    const zonas = {}, lab = document.createElement("div"); lab.id = "lab3"; box.appendChild(lab);
    Z.filter(z => z.id_zona !== "TERRENO").forEach(z => {
      const x = P.num(z.x_m), y = P.num(z.y_m), ww = P.num(z.largura_x_m), ll = P.num(z.comprimento_y_m), edif = z.tipo_zona === "EDIFICACAO", dentroEdif = !!(z.id_zona_pai && Z.find(q => q.id_zona === z.id_zona_pai && q.tipo_zona === "EDIFICACAO"));
      const g = new THREE.BoxGeometry(ww, 1, ll); g.translate(0, 0.5, 0);
      const mat = new THREE.MeshLambertMaterial({ color: SIT.semObra.cor, transparent: true, opacity: edif ? 0.25 : 0.95, depthWrite: !edif, emissive: 0x000000 });
      const mesh = new THREE.Mesh(g, mat); mesh.position.set(x + ww / 2, dentroEdif ? 0.02 : 0, -(y + ll / 2));
      mesh.userData = { id: z.id_zona };
      const contorno = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })); contorno.position.copy(mesh.position);
      scene.add(mesh); scene.add(contorno);
      const rot = document.createElement("div"); rot.className = "m3-rot"; lab.appendChild(rot);
      zonas[z.id_zona] = { rotOff: 0, id: z.id_zona, nome: z.nome_zona, tipo: z.tipo_zona, pai: z.id_zona_pai || null, edif, dentroEdif, H: Math.max(P.num(z.altura_m), 0.8), mesh, contorno, rot, w: ww, l: ll };
    });
    Object.values(zonas).filter(o => o.l > 150 && !o.edif).sort((a, b) => a.mesh.position.x - b.mesh.position.x).forEach((o, i, arr) => { o.rotOff = (-0.38 + 0.76 * (arr.length > 1 ? i / (arr.length - 1) : 0.5)) * o.l; });

    // câmera orbital: arrastar gira, botão direito/Shift move, rolagem aproxima
    const cs = { alvo: new THREE.Vector3(TW / 2, 0, -TL / 2), az: 0.55, pol: 0.85, dist: Math.max(TL * 0.95, 400) };
    let arr = false, mover = false, px = 0, py = 0, clique = null;
    const c = ren.domElement, ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); c.style.touchAction = "none";
    const mexeu = () => EXT.interacao.forEach(f => f());
    c.addEventListener("contextmenu", e => e.preventDefault());
    c.addEventListener("pointerdown", e => { arr = true; mover = e.button === 2 || e.shiftKey; px = e.clientX; py = e.clientY; clique = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
    c.addEventListener("pointerup", e => { arr = false; if (clique && Math.abs(e.clientX - clique[0]) + Math.abs(e.clientY - clique[1]) < 5) { atualizarMouse(e); const z = zonaSob(); selecionar(z ? z.alvoInfo : null); } });
    const atualizarMouse = e => { const r = c.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); th.mouse = [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener("pointermove", e => {
      if (arr && mover) { mexeu(); const k = cs.dist * 0.0012, dx = (e.clientX - px) * k, dy = (e.clientY - py) * k; cs.alvo.x -= dx * Math.cos(cs.az) + dy * Math.sin(cs.az); cs.alvo.z -= -dx * Math.sin(cs.az) + dy * Math.cos(cs.az); }
      else if (arr) { mexeu(); cs.az -= (e.clientX - px) * 0.006; cs.pol = Math.max(0.15, Math.min(1.45, cs.pol + (e.clientY - py) * 0.005)); }
      px = e.clientX; py = e.clientY; atualizarMouse(e);
    });
    c.addEventListener("pointerleave", () => { th.mouse = null; $("#tip3").style.display = "none"; });
    c.addEventListener("wheel", e => { e.preventDefault(); mexeu(); cs.dist = Math.max(80, Math.min(1900, cs.dist * (1 + e.deltaY * 0.001))); }, { passive: false });

    const zonaSob = () => {
      ray.setFromCamera(mouse, cam);
      const hit = ray.intersectObjects(Object.values(zonas).map(z => z.mesh).concat(th.pick, th.equip || []), false)[0];
      if (!hit) return null;
      if (hit.object.userData.equip) return { equip: hit.object.userData.equip };
      const z = zonas[hit.object.userData.id]; return z ? { zona: z, alvoInfo: z.herdaDe || z.id } : null;
    };
    th = { scene, cam, ren, zonas, cs, hemi, sol, chao, borda, grade, TW, TL, box, mouse: null, equip: [], pick: [], grupos: [], info: {}, sel: null, zonaSob };
    new (root.ResizeObserver || function () { return { observe() {} }; })(() => { const w2 = box.clientWidth, h2 = box.clientHeight; if (w2 && h2) { ren.setSize(w2, h2); cam.aspect = w2 / h2; cam.updateProjectionMatrix(); EXT.resize.forEach(f => f()); } }).observe(box);
    EXT.init.forEach(f => f(ctx));

    const v = new THREE.Vector3(); let t0 = performance.now();
    (function laco(t) {
      const dt = Math.min(0.1, Math.max(0, ((t || performance.now()) - t0) / 1000)); t0 = t || performance.now();
      EXT.frame.forEach(f => f(dt));
      cam.position.set(cs.alvo.x + cs.dist * Math.sin(cs.pol) * Math.sin(cs.az), cs.dist * Math.cos(cs.pol), cs.alvo.z + cs.dist * Math.sin(cs.pol) * Math.cos(cs.az)); cam.lookAt(cs.alvo);
      const W = c.clientWidth, Hh = c.clientHeight;
      Object.values(zonas).forEach(z => {
        z.rotX = null;
        if (!z.rotVisivel) { z.rot.style.display = "none"; return; }
        v.set(z.mesh.position.x, z.mesh.position.y + z.mesh.scale.y + 2, z.mesh.position.z + z.rotOff).project(cam);
        if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { z.rot.style.display = "none"; return; }
        z.rotX = (v.x + 1) / 2 * W; z.rotY = (1 - v.y) / 2 * Hh;
        z.rot.style.display = "block"; z.rot.style.left = z.rotX + "px"; z.rot.style.top = z.rotY + "px";
      });
      EXT.depois.forEach(f => f(W, Hh));
      const tip = $("#tip3");
      if (th.mouse && !arr) {
        const s = zonaSob();
        if (s && s.equip) { const q = s.equip; tip.style.display = "block"; tip.innerHTML = `<b>${esc(q.id)}</b> · ${esc(q.descricao)}<br>${esc(q.frase)}`; }
        else if (s && s.zona && th.info[s.alvoInfo]) { const i = th.info[s.alvoInfo]; tip.style.display = "block"; tip.innerHTML = `${SIT[i.sit].icone} <b>${esc(i.nome)}</b><br>${esc(i.frase)}<br><small>clique para ver as atividades</small>`; }
        else tip.style.display = "none";
        if (tip.style.display === "block") { tip.style.left = Math.min(th.mouse[0] + 14, W - 260) + "px"; tip.style.top = Math.min(th.mouse[1] + 14, Hh - 90) + "px"; }
      }
      ren.render(scene, cam); requestAnimationFrame(laco);
    })();
    return true;
  }

  function fraseZona(z, sit) {
    if (sit === "semObra") return "Nenhuma atividade da obra nesta área.";
    if (sit === "pronta") return "100% pronta.";
    const base = `${pct(z.av)} pronta · deveria estar em ${pct(z.plan)}`;
    if (sit === "critica") return base + ` · está segurando a data de entrega (${z.criticasAtrasadas.join(", ")}).`;
    if (sit === "atrasada") return base + " · atrasada.";
    if (sit === "naoComecou") return "Ainda não começou — e pelo plano nem deveria.";
    return base + " · no ritmo.";
  }

  function atualizar(ctx) {
    if (!iniciar(ctx)) return;
    const THREE = root.THREE, { M, P, D } = ctx, slider = $("#sl3"), ini = M.dataDeDu(1);
    th.ctx = ctx;
    const total = Math.max(1, Math.ceil(P.diasEntre(ini, D) / 7)); slider.max = total;
    if (th.ultimoD !== D || +slider.value > total) slider.value = total; th.ultimoD = D;
    $("#hoje3").onclick = () => { slider.value = slider.max; atualizar(ctx); };
    const n = +slider.value, data = n >= total ? D : P.addDias(ini, n * 7);
    $("#dt3").textContent = dbr(data) + (data === D ? " · hoje (data de status)" : "");
    const E = P.evm(M, data), Z = P.zonas(M, data, E), PV = P.previsao(M, data), criticas = new Set(PV.critica || []);
    const porId = {}; E.lista.forEach(a => { porId[a.id] = a; });
    th.info = {}; th.E = E; th.PV = PV; th.data = data;

    // 1) situação de cada área + cor e altura na cena
    Z.forEach(z => { const o = th.zonas[z.id]; if (!o) return; o.herdaDe = null;
      const sit = situacao(z, criticas, porId); o.sit = sit; o.dados = z;
      th.info[z.id] = { id: z.id, nome: z.nome, sit, av: z.av, plan: z.plan, atividades: z.atividades || [], frase: fraseZona(z, sit), criticas: z.criticasAtrasadas || [] };
      const tem = z.av != null, vis = o.H;
      o.mesh.material.color.setHex(SIT[sit].cor); o.mesh.material.emissive.setHex(0x000000);
      if (o.edif) o.mesh.material.opacity = sit === "critica" ? 0.55 : 0.25;
      o.altAlvo = tem ? Math.max(0.15, vis * (0.06 + 0.94 * z.av)) : vis;
      H.anima(o.mesh, "y", o.altAlvo);
      H.anima(o.contorno, "y", tem ? Math.max(0.15, vis * (0.06 + 0.94 * z.plan)) : vis);
      o.rotVisivel = !!o.rotFixo;
      o.rot.style.borderLeftColor = SIT[sit].css; o.rot.textContent = `${o.nome.split(" (")[0]} · ${pct(z.av)}`;
    });
    // áreas dentro de uma edificação, sem obra própria, mostram a situação da edificação
    Object.values(th.zonas).forEach(o => { if (o.pai && th.zonas[o.pai] && th.zonas[o.pai].edif && o.sit === "semObra" && th.zonas[o.pai].sit) {
      o.herdaDe = o.pai; o.mesh.material.color.setHex(SIT[th.zonas[o.pai].sit].cor); o.altAlvo = Math.max(0.15, th.zonas[o.pai].altAlvo * 0.95); H.anima(o.mesh, "y", o.altAlvo); } });
    if (th.sel && th.zonas[th.sel]) th.zonas[th.sel].mesh.material.emissive.setHex(0x1e3a8a);

    // 2) equipamentos do dia (tabela 17): último dia apontado até a data, até 7 dias antes
    th.grupos.forEach(g => th.scene.remove(g)); th.grupos = []; th.equip = [];
    const ap = M.g("17_equipamentos_apontamento"), dias = [...new Set(ap.map(r => P.ymd(r.data)).filter(d => d && d <= data))].sort();
    const dia = dias.length && P.diasEntre(dias[dias.length - 1], data) <= 7 ? dias[dias.length - 1] : null;
    const cad = {}; M.g("06_equipamentos").forEach(r => { cad[r.id_equipamento] = r; });
    const lista = dia ? ap.filter(r => P.ymd(r.data) === dia) : [], ocup = {};
    lista.forEach(r => {
      const a = M.A[r.id_atividade], zid = a && a.zona && th.zonas[a.zona] ? a.zona : "CANTEIRO", z = th.zonas[zid]; if (!z) return;
      const i = (ocup[zid] = (ocup[zid] || 0) + 1) - 1, por = Math.max(1, Math.floor(z.w / 11));
      const op = P.num(r.horas_operando), man = P.num(r.horas_manutencao_corretiva) + P.num(r.horas_manutencao_preventiva);
      const estado = man > 0 ? "em manutenção" : op > 0 ? "trabalhando" : "parado";
      const g = new THREE.Group(), corpo = new THREE.Mesh(new THREE.BoxGeometry(5, 2.6, 7.5), new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
      corpo.position.y = 1.6; const cabine = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 2.6), new THREE.MeshLambertMaterial({ color: 0x1f2937 })); cabine.position.set(0, 4, -1.8);
      const luz = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: estado === "trabalhando" ? 0x22c55e : estado === "parado" ? 0x9ca3af : 0xef4444 })); luz.position.set(0, 5.8, -1.8);
      g.add(corpo); g.add(cabine); g.add(luz); g.userData.zona = zid;
      g.position.set(z.mesh.position.x - z.w / 2 + 7 + (i % por) * 11, z.mesh.position.y + 0.2, z.mesh.position.z - z.l / 2 + 7 + Math.floor(i / por) * 12);
      const dados = { id: r.id_equipamento, descricao: (cad[r.id_equipamento] || {}).descricao || "", frase: `${estado} em ${dbr(dia)} · ${r.horas_operando} h operando · área ${zid}` };
      [corpo, cabine, luz].forEach(m => { m.userData.equip = dados; });
      th.scene.add(g); th.grupos.push(g); th.equip.push(corpo, cabine, luz);
    });

    // 3) frase-resumo, barra geral, legenda e painel lateral
    const contagem = {}; Object.values(th.info).forEach(i => { contagem[i.sit] = (contagem[i.sit] || 0) + 1; });
    const seguram = Object.values(th.info).filter(i => i.sit === "critica");
    const corGeral = E.avancoReal >= E.avancoPlan - FOLGA_RITMO ? SIT.andamento.css : seguram.length ? SIT.critica.css : SIT.atrasada.css;
    $("#m3Resumo").innerHTML = `Em <b>${dbr(data)}</b>, a obra está <b>${pct(E.avancoReal)} pronta</b>. Pelo plano, deveria estar em <b>${pct(E.avancoPlan)}</b>.` +
      `<div class="m3-geral" title="Barra = quanto está pronto; traço branco = quanto deveria estar"><i style="width:${(100 * E.avancoReal).toFixed(1)}%;background:${corGeral}"></i><em style="left:calc(${(100 * E.avancoPlan).toFixed(1)}% - 1px)"></em></div>` +
      `<small>Barra colorida = o que já está pronto · traço branco = onde deveria estar.</small><br>` +
      (seguram.length ? `${SIT.critica.icone} <b>O que está segurando a entrega:</b> ${seguram.map(i => esc(i.nome.split(" (")[0])).join(", ")}. ` : "") +
      (PV.dataFim ? `<b>Previsão de entrega:</b> ${dbr(PV.dataFim)}` + (PV.atrasoContrato > 0 ? ` — <b>${PV.atrasoContrato} dias úteis depois do prazo do contrato</b>.` : " — dentro do prazo do contrato.") : "");
    $("#m3Legenda").innerHTML = ["critica", "atrasada", "andamento", "naoComecou", "pronta"].map(k => `<span><i style="background:${SIT[k].css}"></i>${SIT[k].nome}${contagem[k] ? ` <b>(${contagem[k]})</b>` : ""}</span>`).join("") +
      `<span><i style="background:transparent;border:1px dashed #fff"></i>Contorno = altura prevista</span><span title="Luz verde = trabalhando · cinza = parada · vermelha = em manutenção"><i style="background:#22c55e;border-radius:50%"></i>Máquina trabalhando no dia</span>`;
    const itens = Object.values(th.info).filter(i => i.sit !== "semObra" && !(th.zonas[i.id] && th.zonas[i.id].dentroEdif && !i.atividades.length)).sort((a, b) => SIT[a.sit].ordem - SIT[b.sit].ordem || (a.av || 0) - (b.av || 0));
    $("#m3Lista").innerHTML = `<div style="font-weight:700;margin:2px 2px 4px">Áreas <small style="font-weight:400;opacity:.75">· clique para ver as atividades</small></div>` +
      itens.map(i => `<div class="m3-item${th.sel === i.id ? " sel" : ""}" data-z="${esc(i.id)}"><div class="t"><span>${SIT[i.sit].icone} ${esc(i.nome.split(" (")[0])}</span><span>${pct(i.av)}</span></div>` +
        `<div class="b"><i style="width:${(100 * (i.av || 0)).toFixed(1)}%;background:${SIT[i.sit].css}"></i>${i.plan != null && i.sit !== "pronta" ? `<em style="left:calc(${(100 * i.plan).toFixed(1)}% - 1px)"></em>` : ""}</div>` +
        `<small>${esc(i.sit === "pronta" ? "Pronta" : i.sit === "naoComecou" ? "Ainda não começou" : `deveria estar em ${pct(i.plan)} · ${SIT[i.sit].curto}`)}</small></div>`).join("");
    document.querySelectorAll("#m3Lista .m3-item").forEach(el => (el.onclick = () => selecionar(el.dataset.z)));

    // 4) detalhes técnicos (para o professor), recolhidos
    $("#leg3").innerHTML = `<details><summary style="cursor:pointer">Detalhes técnicos (regras usadas)</summary><ul style="margin:8px 0 0 18px;line-height:1.6">
      <li>Avanço da área = média do avanço das suas atividades, ponderada pelo custo orçado (Anexo B). Altura do bloco = avanço; contorno branco = previsto na linha de base.</li>
      <li><b>Segurando a entrega</b> = atividade crítica (folga ≤ 0 na previsão da rede nesta data) com real abaixo do previsto. <b>Atrasada</b> = mais de ${Math.round(FOLGA_RITMO * 100)} pontos abaixo do previsto.</li>
      <li>Máquinas: último dia apontado na tabela 17 até a data (${dia ? dbr(dia) : "nenhum nesta semana"}); equipamento sem atividade vai para o canteiro. ${lista.length} máquina(s) na cena.</li>
      <li>Navegação: arraste para girar, role para aproximar, botão direito (ou Shift) + arraste para mover a vista.</li></ul></details>`;
    $("#msg3").textContent = "";
    EXT.update.forEach(f => f({ data, E, PV, dia, lista }));
    if (th.sel) selecionar(th.sel, true);
  }

  function selecionar(id, manterAberto) {
    const box = $("#info3"); if (!th) return;
    Object.values(th.zonas).forEach(o => { o.mesh.material.emissive.setHex(0x000000); o.rotVisivel = !!o.rotFixo; o.selecionada = false; });
    if (!id || !th.info[id]) { th.sel = null; box.style.display = "none"; document.querySelectorAll("#m3Lista .m3-item").forEach(el => el.classList.remove("sel")); EXT.sel.forEach(f => f(null, false)); return; }
    th.sel = id; const i = th.info[id], E = th.E; th.zonas[id].mesh.material.emissive.setHex(0x1e3a8a); th.zonas[id].rotVisivel = true; th.zonas[id].selecionada = true;
    document.querySelectorAll("#m3Lista .m3-item").forEach(el => el.classList.toggle("sel", el.dataset.z === id));
    const linhas = i.atividades.map(a => E.lista.find(x => x.id === a)).filter(Boolean).map(a => {
      const sit = a.av >= 0.995 ? "pronta" : i.criticas.includes(a.id) ? "critica" : a.av < a.plan - 0.005 ? "atrasada" : a.av <= 0.005 && a.plan <= 0.005 ? "naoComecou" : "andamento";
      return `<tr><td>${SIT[sit].icone}</td><td><b>${esc(a.nome)}</b> <small>(${esc(a.id)})</small><div class="m3-item" style="padding:0;border:0;background:none;cursor:default"><div class="b"><i style="width:${(100 * a.av).toFixed(1)}%;background:${SIT[sit].css}"></i>${sit !== "pronta" ? `<em style="left:calc(${(100 * a.plan).toFixed(1)}% - 1px)"></em>` : ""}</div></div></td><td style="white-space:nowrap">${pct(a.av)} pronta<br><small>deveria ${pct(a.plan)}</small></td></tr>`;
    });
    box.style.display = "block";
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">${SIT[i.sit].icone} ${esc(i.nome)}</h3><button class="btn btn-ghost btn-xs" id="m3Fechar">Fechar</button></div>
      <p style="margin:6px 0 10px">${esc(i.frase)}</p>` + (linhas.length ? `<table class="data-table"><tbody>${linhas.join("")}</tbody></table>` : `<p class="section-sub">Nenhuma atividade ligada a esta área.</p>`);
    $("#m3Fechar").onclick = () => selecionar(null);
    if (!manterAberto) box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    EXT.sel.forEach(f => f(id, !manterAberto));
  }

  function reproduzir(ctx) {
    const b = $("#play3"), s = $("#sl3");
    if (play) { clearInterval(play); play = null; b.innerHTML = '<i data-lucide="play"></i>Ver a obra crescer'; return; }
    if (+s.value >= +s.max) s.value = 0; b.innerHTML = '<i data-lucide="pause"></i>Pausar';
    play = setInterval(() => { if (+s.value >= +s.max) { clearInterval(play); play = null; b.innerHTML = '<i data-lucide="play"></i>Ver a obra crescer'; return; } s.value = +s.value + 1; atualizar(ctx()); }, 380);
  }

  root.MODELO3D = { atualizar, reproduzir, selecionar, SIT, visual: true };

  // ===================== itens da rodada 1 =====================

  // ---- Item 1: enquadramento do terreno inteiro, vistas prontas e voo suave (inclusive até a área clicada) ----
  (function () {
    let voo = null, mexeu = false;
    const giro = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
    // menor distância em que os cantos da caixa (x0..x1, z0..z1, altura hMax) cabem na tela, olhando de az/pol
    function enquadrar(x0, z0, x1, z1, hMax, az, pol) {
      const THREE = root.THREE, cam = th.cam.clone(), alvo = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), v = new THREE.Vector3(), cantos = [];
      [x0, x1].forEach(x => [z0, z1].forEach(z => [0, hMax].forEach(y => cantos.push([x, y, z]))));
      let dist = 40;
      for (; dist < 1900; dist *= 1.03) {
        cam.position.set(alvo.x + dist * Math.sin(pol) * Math.sin(az), dist * Math.cos(pol), alvo.z + dist * Math.sin(pol) * Math.cos(az)); cam.lookAt(alvo); cam.updateMatrixWorld();
        if (cantos.every(c => { v.set(c[0], c[1], c[2]).project(cam); return v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.85; })) break;
      }
      return { alvo, dist, az, pol };
    }
    function caixa(ids, az, pol) {
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, h = 0;
      ids.forEach(id => { const o = th.zonas[id]; if (!o) return; const p = o.mesh.position; x0 = Math.min(x0, p.x - o.w / 2); x1 = Math.max(x1, p.x + o.w / 2); z0 = Math.min(z0, p.z - o.l / 2); z1 = Math.max(z1, p.z + o.l / 2); h = Math.max(h, o.H); });
      return enquadrar(x0, z0, x1, z1, h, az, pol);
    }
    const VISTAS = {
      geral: ["Geral", "Terreno inteiro", () => enquadrar(0, -th.TL, th.TW, 0, 12, Math.PI / 2, 0.92)],
      galpao: ["Galpão", "Galpão, docas e prédios de apoio", () => caixa(["GALPAO", "DOCAS", "APOIO", "UTIL"], 0.75, 0.95)],
      patio: ["Pátio", "Pátio de manobras, docas e canteiro", () => caixa(["PATIO", "DOCAS", "CANTEIRO"], 1.25, 0.85)],
      gates: ["Gates", "Gates e quadras de contêineres", () => caixa(["GAT", "PCH", "PVZ", "REF"], 2.35, 0.95)]
    };
    const voar = d => { voo = d; };
    EXT.init.push(() => {
      Object.assign(th.cs, VISTAS.geral[2]());
      th.voarVista = k => { if (VISTAS[k]) voar(VISTAS[k][2]()); };
      const bar = $("#section-m3d .m3-controles"), g = document.createElement("span");
      g.className = "m3-vistas"; g.setAttribute("role", "group"); g.setAttribute("aria-label", "Vistas prontas");
      g.innerHTML = '<span class="m3-sep"></span><span class="m3-vistas-rot">Vista</span>' + Object.entries(VISTAS).map(([k, v]) => `<button class="btn btn-ghost btn-xs" type="button" data-vista="${k}" title="${v[1]}">${v[0]}</button>`).join("");
      bar.insertBefore(g, bar.querySelector(".m3-sep"));
      g.querySelectorAll("[data-vista]").forEach(b => (b.onclick = () => { mexeu = true; th.voarVista(b.dataset.vista); }));
      const s = document.createElement("style"); s.textContent = "#section-m3d .m3-vistas{display:inline-flex;align-items:center;gap:4px}#section-m3d .m3-vistas-rot{font-size:12px;color:var(--text-tertiary);margin:0 2px 0 6px}";
      document.head.appendChild(s);
    });
    // enquanto ninguém mexeu, o enquadramento acompanha o tamanho da tela (a seção pode abrir oculta)
    EXT.resize.push(() => { if (!mexeu && !voo) Object.assign(th.cs, VISTAS.geral[2]()); });
    EXT.interacao.push(() => { mexeu = true; voo = null; });
    EXT.frame.push(dt => {
      if (!voo) return;
      const cs = th.cs, k = 1 - Math.pow(1 - 0.07, dt * 60);
      cs.alvo.lerp(voo.alvo, k); cs.dist += (voo.dist - cs.dist) * k; cs.az += giro(cs.az, voo.az) * k; cs.pol += (voo.pol - cs.pol) * k;
      if (cs.alvo.distanceTo(voo.alvo) < 0.3 && Math.abs(voo.dist - cs.dist) < 0.3 && Math.abs(giro(cs.az, voo.az)) < 0.002 && Math.abs(voo.pol - cs.pol) < 0.002) voo = null;
    });
    // clique numa área (na cena ou na lista): a câmera voa até ela, sem mudar o ângulo de quem está olhando
    EXT.sel.push((id, deClique) => {
      if (!id || !deClique || !th.zonas[id]) return;
      mexeu = true; const o = th.zonas[id], p = o.mesh.position;
      voar(enquadrar(p.x - o.w / 2, p.z - o.l / 2, p.x + o.w / 2, p.z + o.l / 2, o.H, th.cs.az, Math.min(Math.max(th.cs.pol, 0.6), 1.05)));
    });
  })();

  // ---- Item 2: sombras suaves, céu em degradê, névoa leve e entorno claro (parece terreno, não gráfico) ----
  EXT.init.push(() => {
    const THREE = root.THREE, { ren, scene, sol, hemi, TW, TL } = th, cx = TW / 2, cz = -TL / 2;
    ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
    sol.intensity = 0.9; sol.position.set(cx - 240, 430, cz + 210); sol.target.position.set(cx, 0, cz); scene.add(sol.target);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006;
    const sc = sol.shadow.camera, r = Math.hypot(TW, TL) / 2 + 25; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 50; sc.far = 1500; sc.updateProjectionMatrix();
    hemi.color.setHex(0xe0f2fe); hemi.groundColor.setHex(0x7c7466); hemi.intensity = 0.72;
    // céu: degradê pintado num canvas e usado como fundo
    const cv = document.createElement("canvas"); cv.width = 2; cv.height = 256;
    const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#4f86c6"); gr.addColorStop(0.5, "#9fc2e6"); gr.addColorStop(1, "#e4ecf3");
    g.fillStyle = gr; g.fillRect(0, 0, 2, 256); scene.background = new THREE.CanvasTexture(cv);
    scene.fog = new THREE.Fog(0xdde6ee, 1000, 3000);
    // terreno de terra compactada, entorno com vegetação rasteira e uma via de acesso ao sul
    th.chao.material.color.setHex(CER ? 0xa09e95 : 0xb8ad97); th.chao.receiveShadow = true; th.borda.material.color.setHex(0x6b6152);
    const ent = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ color: CER ? 0x8b8b84 : 0x8f9a78 })); ent.rotation.x = -Math.PI / 2; ent.position.set(cx, -0.3, cz); ent.receiveShadow = true; scene.add(ent);
    const via = new THREE.Mesh(new THREE.PlaneGeometry(1400, 16), new THREE.MeshLambertMaterial({ color: 0x3a3d42 })); via.rotation.x = -Math.PI / 2; via.position.set(cx, -0.15, 14); via.receiveShadow = true; scene.add(via);
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(1400, 0.4), new THREE.MeshBasicMaterial({ color: 0xf5f5f4 })); faixa.rotation.x = -Math.PI / 2; faixa.position.set(cx, -0.1, 14); scene.add(faixa);
    th.grade.visible = false; // a grade de 20 m deixava a cena com cara de gráfico; a escala agora vem dos contêineres e da via
    $("#cv3").style.background = "#cfdcea";
    Object.values(th.zonas).forEach(o => { o.mesh.castShadow = true; o.mesh.receiveShadow = true; });
  });
  EXT.update.push(() => th.grupos.forEach(g => g.traverse(m => { if (m.isMesh) m.castShadow = true; })));

  // ---- Item 3: animação suave — cada valor guarda o alvo e se aproxima um pouco a cada quadro (fator 0,12 a 60 quadros/s) ----
  (function () {
    const vivos = new Set();
    H.anima = (obj, eixo, v, prop) => { const p = prop || "scale", a = obj.userData.alvos || (obj.userData.alvos = {}); a[p + "." + eixo] = v; vivos.add(obj); };
    EXT.frame.push(dt => {
      const k = 1 - Math.pow(1 - 0.12, dt * 60);
      vivos.forEach(obj => {
        let fim = true; const a = obj.userData.alvos;
        Object.keys(a).forEach(ch => { const [p, e] = ch.split("."), d = a[ch] - obj[p][e]; if (Math.abs(d) > 0.002) { obj[p][e] += d * k; fim = false; } else obj[p][e] = a[ch]; });
        if (fim) vivos.delete(obj);
      });
    });
  })();

  // ---- Item 4: zonas planas (pátio, gates e quadras) — o avanço vira asfalto escuro crescendo da borda sul;
  //      o previsto vira uma linha branca transversal; a moldura mantém a cor da situação ----
  (function () {
    const PLANAS = ["PATIO", "GAT", "PCH", "PVZ", "REF"], TERRA = CER ? 0x8a867c : 0x9c8b6e, ASFALTO = 0x2c3036, B = 1.5;
    EXT.init.push(() => {
      const THREE = root.THREE;
      PLANAS.forEach(id => {
        const o = th.zonas[id]; if (!o) return;
        const p = o.mesh.position, sul = p.z + o.l / 2, comp = o.l - 2 * B, larg = o.w - 2 * B;
        o.plana = true; o.contorno.visible = false; o.comp = comp; o.sul = sul - B;
        // asfalto: caixa de 1 m de comprimento que cresce para o norte (escala z = metros pavimentados)
        const gF = new THREE.BoxGeometry(larg, 0.4, 1); gF.translate(0, 0.2, -0.5);
        const fill = new THREE.Mesh(gF, new THREE.MeshLambertMaterial({ color: ASFALTO })); fill.position.set(p.x, 0, o.sul); fill.scale.z = 0.001;
        fill.receiveShadow = true; fill.userData = { id }; th.scene.add(fill); th.pick.push(fill);
        // moldura na cor da situação (o semáforo continua valendo para a área inteira)
        const mm = new THREE.MeshLambertMaterial({ color: SIT.semObra.cor }), mold = new THREE.Group();
        [[o.w, B, 0, o.l / 2 - B / 2], [o.w, B, 0, -o.l / 2 + B / 2], [B, o.l, o.w / 2 - B / 2, 0], [B, o.l, -o.w / 2 + B / 2, 0]].forEach(([w, l, dx, dz]) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, l), mm); m.position.set(dx, 0.35, dz); m.userData = { id }; m.receiveShadow = true; mold.add(m); th.pick.push(m);
        });
        mold.position.set(p.x, 0, p.z); th.scene.add(mold);
        // previsto: linha branca atravessando a área na posição "comprimento × previsto"
        const lin = new THREE.Mesh(new THREE.BoxGeometry(larg + 2, 1.1, 1.4), new THREE.MeshBasicMaterial({ color: 0xffffff })); lin.position.set(p.x, 0.55, o.sul); th.scene.add(lin);
        Object.assign(o, { fill, moldMat: mm, lin });
      });
    });
    EXT.update.push(() => {
      PLANAS.forEach(id => {
        const o = th.zonas[id], i = th.info[id]; if (!o || !o.fill) return;
        const av = (i && i.av) || 0, plan = i ? i.plan : null, sit = (i && i.sit) || "semObra";
        o.mesh.material.color.setHex(TERRA); o.altAlvo = 0.2; H.anima(o.mesh, "y", 0.2);
        o.moldMat.color.setHex(SIT[sit].cor);
        H.anima(o.fill, "z", Math.max(0.001, o.comp * av));
        o.lin.visible = plan != null && sit !== "pronta";
        if (plan != null) H.anima(o.lin, "z", o.sul - o.comp * plan, "position");
      });
      const leg = $("#m3Legenda");
      if (leg) leg.insertAdjacentHTML("beforeend", `<span><i style="background:#2c3036"></i>Pátio e quadras: asfalto escuro = já pavimentado</span><span><i style="background:#fff;border:1px solid #94a3b8;height:4px"></i>Linha branca = até onde deveria estar</span>`);
    });
  })();

  // ---- Item 5: pilhas de contêineres de 40 pés (InstancedMesh) nas quadras — quantidade = capacidade da quadra × avanço real;
  //      ocupam primeiro o lado sul, o mesmo que o asfalto pavimenta primeiro. Tons sóbrios para não confundir com o semáforo ----
  (function () {
    const QUADRAS = { PCH: [0x8e4a3c, 0x74392f, 0x2f4d78, 0x3b5f8c, 0x8a6236], PVZ: [0x8b9199, 0x9ca3af, 0x6f767f], REF: [0xf4f6f8, 0xe2e6ea] };
    const CL = 12.2, CW = 2.44, CH = 2.6, PASSO_L = 12.8, PASSO_W = 2.8, BLOCO_L = 5, RUA_L = 14, BLOCO_W = 6, RUA_W = 9, MARGEM = 3, PISO = 0.4;
    const rnd = s => { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); }; // pseudoaleatório fixo: as pilhas não mudam a cada recarga
    const grupos = {};
    EXT.init.push(() => {
      const THREE = root.THREE, m4 = new THREE.Matrix4(), cor = new THREE.Color();
      Object.keys(QUADRAS).forEach((id, qi) => {
        const o = th.zonas[id]; if (!o || !o.sul) return;
        const x0 = o.mesh.position.x - o.w / 2 + 1.5 + MARGEM, larg = o.w - 3 - 2 * MARGEM, comp = o.comp - 2 * MARGEM;
        const fil = []; for (let x = 0, n = 0; x + CW <= larg; n++) { fil.push(x0 + x + CW / 2); x += PASSO_W; if ((n + 1) % BLOCO_W === 0) x += RUA_W; }
        const bai = []; for (let z = 0, n = 0; z + CL <= comp; n++) { bai.push(o.sul - MARGEM - z - CL / 2); z += PASSO_L; if ((n + 1) % BLOCO_L === 0) z += RUA_L; }
        const pos = []; let k = qi * 1000;
        bai.forEach(zc => fil.forEach(xc => { k++; const alt = 1 + Math.floor(rnd(k) * 4); for (let a = 0; a < alt; a++) pos.push([xc, PISO + CH / 2 + a * CH, zc, QUADRAS[id][Math.floor(rnd(k * 7.3 + a) * QUADRAS[id].length)]]); }));
        if (!pos.length) return;
        const im = new THREE.InstancedMesh(new THREE.BoxGeometry(CW, CH * 0.97, CL), new THREE.MeshLambertMaterial({ color: 0xffffff }), pos.length);
        pos.forEach((s, i) => { m4.makeTranslation(s[0], s[1], s[2]); im.setMatrixAt(i, m4); im.setColorAt(i, cor.setHex(s[3])); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; th.scene.add(im);
        grupos[id] = { im, max: pos.length, alvo: 0, atual: 0 };
      });
      th.conteineres = grupos;
    });
    EXT.update.push(() => {
      Object.keys(grupos).forEach(id => { const i = th.info[id]; grupos[id].alvo = Math.round(grupos[id].max * ((i && i.av) || 0)); });
      const leg = $("#m3Legenda");
      if (leg) leg.insertAdjacentHTML("beforeend", `<span><i style="background:linear-gradient(90deg,#8e4a3c 0 33%,#2f4d78 33% 66%,#9ca3af 66%)"></i>Contêineres = espaço já pronto para operar</span>`);
    });
    EXT.frame.push(dt => Object.values(grupos).forEach(g => {
      if (g.atual === g.alvo) return;
      g.atual += (g.alvo - g.atual) * (1 - Math.pow(1 - 0.12, dt * 60)); if (Math.abs(g.alvo - g.atual) < 1) g.atual = g.alvo;
      g.im.count = Math.round(g.atual);
    }));
  })();

  // ---- Item 6: rótulos flutuantes nas zonas principais (sem sobreposição) e legenda + lista numa coluna ao lado, fora da cena ----
  (function () {
    const CURTO = { GALPAO: "Galpão", PATIO: "Pátio", DOCAS: "Docas", APOIO: "Apoio", UTIL: "Utilidades", CANTEIRO: "Canteiro", GAT: "Gates", PCH: "Cheios", PVZ: "Vazios", REF: "Reefer", OFI: "Oficina" };
    const PRIORIDADE = ["GALPAO", "PCH", "PATIO", "PVZ", "GAT", "REF", "CANTEIRO", "APOIO", "UTIL", "OFI", "DOCAS"];
    EXT.init.push(() => {
      Object.keys(CURTO).forEach(id => { if (th.zonas[id]) th.zonas[id].rotFixo = true; });
      const wrap = $("#section-m3d .m3-wrap"), lista = $("#m3Lista"), leg = $("#m3Legenda"), col = document.createElement("div");
      col.className = "m3-coluna"; wrap.insertBefore(col, lista); col.appendChild(leg); col.appendChild(lista);
      const s = document.createElement("style");
      s.textContent = `#section-m3d .m3-coluna{width:300px;flex:none;display:flex;flex-direction:column;border-left:1px solid var(--border);background:var(--surface);max-height:max(420px,calc(100vh - 290px));overflow:hidden}
        #section-m3d .m3-coluna #m3Lista{width:auto;border-left:0;flex:1;min-height:0;max-height:none}
        #section-m3d .m3-coluna .m3-legenda{position:static;max-width:none;flex:none;background:var(--surface);color:var(--text-secondary);border:0;border-bottom:1px solid var(--border);border-radius:0;padding:12px 16px;gap:5px;font-size:12px;line-height:16px}
        #section-m3d .m3-coluna .m3-legenda b{color:var(--text)}
        #section-m3d .m3-rot{font-size:12px;font-weight:600;padding:3px 8px;background:rgba(17,19,24,.82);box-shadow:0 1px 3px rgba(0,0,0,.25);transition:opacity .15s}
        #section-m3d .m3-rot.sel{background:#111318;font-size:13px;z-index:3}
        @media(max-width:900px){#section-m3d .m3-coluna{width:auto;border-left:0;border-top:1px solid var(--border);max-height:none}}`;
      document.head.appendChild(s);
    });
    EXT.update.push(() => Object.entries(CURTO).forEach(([id, nome]) => {
      const o = th.zonas[id], i = th.info[id]; if (!o || !i) return;
      o.rot.textContent = i.sit === "semObra" ? nome : `${nome} · ${pct(i.av)}`; o.rot.style.borderLeftColor = SIT[i.sit].css; o.rotLarg = o.rot.textContent.length * 7 + 22;
    }));
    // a cada quadro: esconde o rótulo que cairia em cima de outro (o selecionado e as áreas maiores têm prioridade)
    EXT.depois.push(() => {
      const ordem = id => { const i = PRIORIDADE.indexOf(id); return i < 0 ? 99 : i; };
      const vis = Object.values(th.zonas).filter(z => z.rotX != null).sort((a, b) => (b.selecionada - a.selecionada) || (ordem(a.id) - ordem(b.id))), ocup = [];
      vis.forEach(z => {
        const w = z.rotLarg || z.rot.textContent.length * 7 + 22, r = [z.rotX - w / 2, z.rotY - 24, z.rotX + w / 2, z.rotY];
        const bate = ocup.some(q => r[0] < q[2] + 4 && r[2] > q[0] - 4 && r[1] < q[3] + 2 && r[3] > q[1] - 2);
        z.rot.classList.toggle("sel", !!z.selecionada);
        if (bate && !z.selecionada) { z.rot.style.display = "none"; return; }
        ocup.push(r);
      });
    });
  })();

  // ---- Item 7: Tour de ~40 s para a apresentação — voa pelas vistas, avança as semanas e mostra frases com os números
  //      lidos do sistema em cada data (nada fixo no código); termina em "Hoje" com a previsão de término ----
  (function () {
    let id = 0;
    const br = n => Math.round(n).toLocaleString("pt-BR");
    function frase(txt) {
      let el = $("#m3Tour");
      if (!el) { el = document.createElement("div"); el.id = "m3Tour"; el.setAttribute("aria-live", "polite"); $("#cv3").appendChild(el); }
      el.style.display = txt ? "block" : "none"; if (txt) el.innerHTML = txt;
      const dica = $("#cv3 .m3-dica"); if (dica) dica.style.visibility = txt ? "hidden" : "";
    }
    function botao(rodando) { const b = $("#tour3"); if (b) b.innerHTML = rodando ? '<i data-lucide="square"></i>Parar tour' : '<i data-lucide="clapperboard"></i>Tour'; }
    const semana = () => `Semana ${$("#sl3").value} · ${dbr(th.data)}: obra <b>${pct(th.E.avancoReal)} pronta</b> · o plano pedia ${pct(th.E.avancoPlan)}`;
    async function tour() {
      const meu = ++id, vivo = () => meu === id, espera = ms => new Promise(r => setTimeout(r, ms));
      const s = $("#sl3"), ctx = th.ctx, ir = n => { s.value = n; atualizar(ctx); }, max = +s.max;
      const andar = async (de, ate, ms) => { const passos = Math.max(1, ate - de); for (let n = de; n <= ate; n++) { if (!vivo()) return false; ir(n); frase(semana()); await espera(ms / passos); } return vivo(); };
      botao(true); selecionar(null);
      const areas = Object.values(th.zonas).filter(z => !z.dentroEdif).length;
      ir(0); th.voarVista("geral");
      frase(`Este é o <b>Terminal Baía Norte</b>: terreno de ${br(th.TW)} × ${br(th.TL)} m e ${areas} áreas de obra. Cada cor mostra a situação da área.`);
      await espera(5000); if (!vivo()) return;
      th.voarVista("patio"); if (!(await andar(0, Math.floor(max / 2), 8000))) return;
      th.voarVista("galpao"); if (!(await andar(Math.floor(max / 2) + 1, max, 8000))) return;
      const g = th.info.GALPAO;
      if (g) frase(`<b>Galpão</b>: ${pct(g.av)} pronto, deveria estar em ${pct(g.plan)} — ${SIT[g.sit].nome.toLowerCase()}.`);
      await espera(5500); if (!vivo()) return;
      th.voarVista("gates");
      // a quantidade de contêineres na cena é ilustrativa (desenho), então a frase usa o avanço real das quadras, que vem do sistema
      const q = [["PCH", "cheios"], ["PVZ", "vazios"], ["REF", "reefer"]].filter(([k]) => th.info[k]).map(([k, n]) => `${n} ${pct(th.info[k].av)} (plano ${pct(th.info[k].plan)})`);
      frase(`<b>Quadras de contêineres</b> prontas para operar: ${q.join(" · ")}. Asfalto escuro e contêineres = pronto; linha branca = onde deveria estar.`);
      await espera(6500); if (!vivo()) return;
      ir(max); th.voarVista("geral");
      const E = th.E, PV = th.PV, seg = Object.values(th.info).filter(i => i.sit === "critica").map(i => i.nome.split(" (")[0]);
      frase(`<b>Hoje, ${dbr(th.data)}</b>: obra ${pct(E.avancoReal)} pronta (o plano pedia ${pct(E.avancoPlan)}).` +
        (PV.dataFim ? ` Previsão de término: <b>${dbr(PV.dataFim)}</b>` + (PV.atrasoContrato > 0 ? ` — ${PV.atrasoContrato} dias úteis depois do contrato.` : " — dentro do prazo do contrato.") : "") +
        (seg.length ? `<br>O que segura a entrega: ${esc(seg.join(", "))}.` : ""));
      await espera(8000); if (!vivo()) return;
      parar();
    }
    function parar(voltarHoje) { id++; frase(""); botao(false); if (voltarHoje && th.ctx) { const s = $("#sl3"); s.value = s.max; atualizar(th.ctx); } }
    EXT.init.push(() => {
      const b = document.createElement("button"); b.className = "btn btn-ghost btn-xs"; b.id = "tour3"; b.type = "button"; b.title = "Passeio automático de 40 segundos pela obra, para apresentar";
      $("#play3").insertAdjacentElement("afterend", b); botao(false);
      b.onclick = () => { if ($("#m3Tour") && $("#m3Tour").style.display === "block") parar(true); else tour(); };
      const s = document.createElement("style");
      s.textContent = `#m3Tour{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);width:min(92%,640px);z-index:5;padding:12px 18px;border-radius:10px;background:rgba(17,19,24,.9);color:#fff;font-size:15px;line-height:22px;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.3);display:none}
        #m3Tour b{color:#fdba74}
        #section-m3d .m3-controles input{min-width:110px}`;
      document.head.appendChild(s);
    });
  })();

  // ===================== rodada 2 (29/11/2026): menos texto, mais imagem =====================

  // ---- Item 8: legenda visual pequena sobre a cena (só cores e uma palavra), lista de áreas fechada por padrão, dica que some ----
  EXT.init.push(() => {
    const leg = document.createElement("div"); leg.className = "m3-leg2"; leg.setAttribute("aria-label", "Legenda das cores");
    leg.innerHTML = [["pronta", "Pronto"], ["andamento", "No ritmo"], ["atrasada", "Atrasado"], ["critica", "Atrasa a entrega"], ["naoComecou", "Não começou"]]
      .map(([k, n]) => `<span><i style="background:${SIT[k].css}"></i>${n}</span>`).join("") + `<span><i class="fantasma"></i>Onde deveria estar</span>`;
    $("#cv3").appendChild(leg);
    const s = document.createElement("style");
    s.textContent = `#section-m3d .m3-leg2{position:absolute;left:12px;top:12px;z-index:3;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100% - 24px);pointer-events:none}
      #section-m3d .m3-leg2 span{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;border-radius:999px;background:rgba(255,255,255,.88);color:#1f2937;font-size:12px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.15)}
      #section-m3d .m3-leg2 i{width:14px;height:14px;border-radius:50%;display:inline-block}
      #section-m3d .m3-leg2 i.fantasma{border-radius:3px;background:rgba(255,255,255,.6);border:1.5px dashed #64748b}
      #section-m3d .m3-coluna .m3-legenda{display:none}
      #section-m3d .m3-wrap.lista-fechada .m3-coluna{display:none}
      #section-m3d .m3-dica{transition:opacity .6s}
      #section-m3d .m3-dica.some{opacity:0;pointer-events:none}`;
    document.head.appendChild(s);
    // a lista de áreas começa fechada (a cena fica maior); quem abrir uma vez, o navegador lembra
    let pref = null; try { pref = localStorage.getItem("lume-m3-lista"); } catch (e) { /* sem storage */ }
    const b = $("#m3Painel"); if (pref === null && b && b.getAttribute("aria-pressed") === "true") b.click();
    // a dica de navegação aparece 6 s e some; volta ao passar o mouse na cena
    const dica = $("#cv3 .m3-dica"), cv = $("#cv3");
    if (dica) { let t = setTimeout(() => dica.classList.add("some"), 6000); cv.addEventListener("pointerenter", () => { dica.classList.remove("some"); clearTimeout(t); t = setTimeout(() => dica.classList.add("some"), 4000); }); }
  });

  // ---- Item 9: rótulos viram anéis de progresso (pizza na cor da situação + tracinho branco onde deveria estar);
  //      o nome só aparece ao passar o mouse ou na área clicada ----
  (function () {
    const NOME = { GALPAO: "Galpão", PATIO: "Pátio", DOCAS: "Docas", APOIO: "Apoio", UTIL: "Utilidades", CANTEIRO: "Canteiro", GAT: "Gates", PCH: "Contêineres cheios", PVZ: "Contêineres vazios", REF: "Reefer", OFI: "Oficina" };
    let sobId = null;
    EXT.init.push(() => {
      const s = document.createElement("style");
      s.textContent = `#section-m3d .m3-rot.anel{background:none;border:0;padding:0;box-shadow:none}
        #section-m3d .m3-rot.anel .cx{display:flex;flex-direction:column;align-items:center;gap:3px}
        #section-m3d .m3-rot.anel .pz{width:38px;height:38px;border-radius:50%;position:relative;box-shadow:0 2px 6px rgba(0,0,0,.35);
          background:conic-gradient(from calc(var(--q) * 3.6deg - 3deg), #111318 0 6deg, transparent 6deg), conic-gradient(#fff calc(var(--p) * 1%), rgba(17,19,24,.45) 0)}
        #section-m3d .m3-rot.anel .pz::before{content:"";position:absolute;inset:5px;border-radius:50%;background:var(--c)}
        #section-m3d .m3-rot.anel .pz b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45)}
        #section-m3d .m3-rot.anel .nm{display:none;background:#111318;color:#fff;font-size:12px;font-weight:600;padding:2px 8px;border-radius:6px;white-space:nowrap}
        #section-m3d .m3-rot.anel.aberto .nm{display:block}
        #section-m3d .m3-rot.anel.aberto .pz{width:46px;height:46px}`;
      document.head.appendChild(s);
    });
    EXT.update.push(() => Object.keys(NOME).forEach(id => {
      const o = th.zonas[id], i = th.info[id]; if (!o || !i) return;
      const p = i.av == null ? 0 : Math.round(100 * i.av), q = i.plan == null || i.sit === "pronta" ? -10 : Math.round(100 * i.plan);
      o.rot.className = "m3-rot anel"; o.rotFixo = i.av != null; if (!o.rotFixo) { o.rotVisivel = false; return; }
      o.rot.innerHTML = `<div class="cx"><span class="pz" style="--p:${p};--q:${q};--c:${SIT[i.sit].css}"><b>${i.av == null ? "–" : p + "%"}</b></span><span class="nm">${NOME[id]}</span></div>`;
      o.rotLarg = 46;
    }));
    // quem está sob o mouse (uma consulta por quadro) abre o nome; o anel fica por cima dos outros
    EXT.frame.push(() => { const s = th.mouse ? th.zonaSob() : null; sobId = s && s.zona ? (s.zona.herdaDe || s.zona.id) : null; });
    EXT.depois.push(() => Object.values(th.zonas).forEach(z => {
      if (!z.rot.classList.contains("anel")) return;
      const aberto = z.selecionada || z.id === sobId; z.rot.classList.toggle("aberto", aberto);
      if (aberto && z.rotX != null) { z.rot.style.display = "block"; z.rot.style.zIndex = 4; } else z.rot.style.zIndex = "";
    }));
  })();

  // ---- Item 10: resumo do topo em três cartões de bater o olho (quanto está pronto, quando entrega, o que atrasa) ----
  (function () {
    const CURTO = { "Edificação principal": "Galpão", "Pátio de manobras e acessos": "Pátio", "Quadras de contêineres cheios": "Contêineres cheios", "Quadras de contêineres vazios": "Contêineres vazios" };
    const curto = n => CURTO[n.split(" (")[0]] || n.split(" (")[0];
    EXT.init.push(() => {
      const s = document.createElement("style");
      s.textContent = `#section-m3d .m3k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 12px}
        #section-m3d .m3k-c{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:var(--radius,10px);background:var(--surface);border:1px solid var(--border)}
        #section-m3d .m3k-ic{flex:none;width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px}
        #section-m3d .m3k-n{font-size:26px;line-height:30px;font-weight:700;color:var(--text);font-variant-numeric:tabular-nums}
        #section-m3d .m3k-t{font-size:13px;color:var(--text-secondary)}
        #section-m3d .m3k-bar{position:relative;height:8px;border-radius:4px;background:var(--surface-2);margin-top:6px;overflow:visible}
        #section-m3d .m3k-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px}
        #section-m3d .m3k-bar em{position:absolute;top:-4px;bottom:-4px;width:3px;border-radius:2px;background:var(--text)}
        #section-m3d .m3k-x{flex:1;min-width:0}
        @media(max-width:900px){#section-m3d .m3k{grid-template-columns:1fr}}`;
      document.head.appendChild(s);
    });
    EXT.update.push(() => {
      const E = th.E, PV = th.PV, atraso = PV.atrasoContrato || 0, seg = Object.values(th.info).filter(i => i.sit === "critica").map(i => curto(i.nome));
      const corAv = E.avancoReal >= E.avancoPlan - FOLGA_RITMO ? SIT.andamento.css : seg.length ? SIT.critica.css : SIT.atrasada.css;
      const ic = (cor, emoji) => `<span class="m3k-ic" style="background:${cor}22;color:${cor}">${emoji}</span>`;
      $("#m3Resumo").innerHTML = `<div class="m3k">
        <div class="m3k-c" title="Barra = o que já está pronto · tracinho = onde deveria estar">${ic(corAv, "🏗️")}<div class="m3k-x"><div class="m3k-n">${pct(E.avancoReal)}</div><div class="m3k-t">da obra pronta · deveria estar em ${pct(E.avancoPlan)}</div>
          <div class="m3k-bar"><i style="width:${(100 * E.avancoReal).toFixed(1)}%;background:${corAv}"></i><em style="left:calc(${(100 * E.avancoPlan).toFixed(1)}% - 1px)"></em></div></div></div>
        <div class="m3k-c">${ic(atraso > 0 ? SIT.critica.css : SIT.pronta.css, "📅")}<div class="m3k-x"><div class="m3k-n">${dbr(PV.dataFim)}</div><div class="m3k-t">${atraso > 0 ? `entrega prevista · <b style="color:${SIT.critica.css}">${atraso} dias úteis atrasada</b>` : "entrega prevista · dentro do prazo"}</div></div></div>
        <div class="m3k-c">${ic(seg.length ? SIT.critica.css : SIT.pronta.css, seg.length ? "⚠️" : "✅")}<div class="m3k-x"><div class="m3k-n" style="font-size:20px">${seg.length ? esc(seg.join(", ")) : "Nada"}</div><div class="m3k-t">está atrasando a entrega</div></div></div>
      </div>`;
    });
  })();

  // ---- Item 11: prédios sólidos que crescem + "fantasma" branco do tamanho que deveriam ter; as subáreas de dentro do galpão
  //      saem da cena (ficavam vermelhas por cima do galpão e confundiam) e as máquinas sobem para o topo do prédio ----
  EXT.init.push(() => {
    const THREE = root.THREE;
    Object.values(th.zonas).forEach(o => {
      if (o.dentroEdif) { o.mesh.layers.set(1); o.contorno.layers.set(1); o.rotFixo = false; return; } // layer 1: nem desenha nem recebe clique
      if (o.plana) return;
      o.H *= 2.5; // prédios com altura exagerada 2,5× (só leitura visual): num terreno de 472 m, 10 m de galpão quase não aparecem
      if (o.edif) { o.mesh.material.transparent = false; o.mesh.material.opacity = 1; o.mesh.material.depthWrite = true; o.mesh.material.needsUpdate = true; }
      const fant = new THREE.Mesh(o.mesh.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false }));
      fant.position.copy(o.mesh.position); fant.scale.y = 0.001; th.scene.add(fant); o.fantasma = fant;
      o.contorno.material.color.setHex(0xffffff); o.contorno.material.opacity = 0.95;
    });
  });
  EXT.frame.push(() => Object.values(th.zonas).forEach(o => { if (o.fantasma) { o.fantasma.scale.y = o.contorno.scale.y; o.fantasma.visible = o.contorno.scale.y > o.mesh.scale.y + 0.05; } }));
  EXT.update.push(() => {
    Object.values(th.zonas).forEach(o => { if (o.edif) o.mesh.material.opacity = 1; });
    th.grupos.forEach(g => { const z = th.zonas[g.userData.zona]; if (z && !z.plana) g.position.y = z.mesh.position.y + (z.altAlvo || 0); });
  });
})(window);

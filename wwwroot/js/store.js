/* Camada de dados.
 *  - Com Supabase configurado (env.js): tudo vai para o banco na nuvem, schema `pcp`, UMA TABELA POR CSV (pcp.rdo_mao_de_obra, pcp.custos_apropriados...),
 *    com as colunas do dossiê + origem (IMPORTACAO | TELA), lancado_por, lancado_em e hash (impede a mesma linha duas vezes). Login opcional: sem login grava como "visitante".
 *  - Sem Supabase (modo demonstração): lê os CSV tratados de dados/ e guarda os lançamentos novos no navegador (localStorage).
 * Os nomes de tabela e de coluna são os do dossiê (01_projeto_parametros ... 30_localizacao_fatores).
 */
(function (root) {
  "use strict";
  const TABELAS = ["01_projeto_parametros", "02_eap", "03_atividades", "04_dependencias", "05_funcoes_mao_de_obra", "06_equipamentos", "07_atividade_recursos", "08_materiais",
    "09_atividade_materiais", "10_fornecedores", "11_calendario", "12_orcamento_linha_de_base", "13_layout_zonas", "14_fluxo_zonas", "15_rdo_mao_de_obra", "16_rdo_producao",
    "17_equipamentos_apontamento", "18_compras_pedidos", "19_estoque_movimentos", "20_custos_apropriados", "21_plano_semanal", "22_restricoes", "23_inspecoes_qualidade",
    "24_ocorrencias_seguranca", "25_demanda_historica", "26_processo_postos", "27_producao_apontamento", "28_manutencao_os", "29_pontos_logisticos", "30_localizacao_fatores"];
  const C = root.CFG || {};
  const configurado = !!(C.SUPABASE_URL && C.SUPABASE_KEY && !/SEU-PROJETO|SUA-CHAVE/.test(C.SUPABASE_URL + C.SUPABASE_KEY));
  let sb = null, usuario = "demonstração";
  const LS = "pcp_tbn_local_v1";
  // Quem lança pela tela (lancado_por): um dos 6 integrantes, escolhido em "Seu nome" e guardado no navegador. A política do banco só aceita estes nomes.
  const EQUIPE = ["Caíque", "Daniele", "Jorge", "Lígia", "Lívia", "Luma"].map(n => n.normalize("NFC")), LS_NOME = "pcp_tbn_nome_v1";
  let nome = (() => { try { const n = localStorage.getItem(LS_NOME); return EQUIPE.includes(n) ? n : ""; } catch (e) { return ""; } })();
  const SCHEMA = C.SUPABASE_SCHEMA || "pcp";
  const pg = t => t.replace(/^\d\d_/, "");                 // 15_rdo_mao_de_obra -> rdo_mao_de_obra
  const CTRL = ["id", "origem", "lancado_por", "lancado_em", "hash", "assistido_ia"]; // assistido_ia: onda 3 (supabase/assistido-ia.sql)
  const paraTexto = v => (v == null ? "" : String(v));       // o motor de cálculo (calc.js) lê tudo como texto, igual ao CSV
  const paraBanco = v => (v == null || String(v).trim() === "" ? null : v); // vazio vira NULL (colunas date/numeric)

  function hashRow(d) { // assinatura estável do registro (evita lançar a mesma linha duas vezes)
    const s = JSON.stringify(Object.keys(d).filter(k => !k.startsWith("_")).sort().map(k => [k, String(d[k] == null ? "" : d[k]).trim()]));
    let a = 5381, b = 0;
    for (let i = 0; i < s.length; i++) { a = ((a << 5) + a) ^ s.charCodeAt(i); b = (Math.imul(b, 31) + s.charCodeAt(i)) | 0; }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  const lerLocal = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const gravarLocal = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* navegador sem storage: segue só em memória */ } };
  let memoria = {}, baseHash = {};

  async function iniciar() {
    if (!configurado) return { modo: "demonstracao", usuario };
    sb = root.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { db: { schema: SCHEMA } });
    const { data } = await sb.auth.getSession();
    if (!data.session) { usuario = "visitante"; return { modo: "nuvem", usuario }; } // acesso livre (supabase/acesso-livre.sql): sem login entra como visitante
    usuario = data.session.user.email; return { modo: "nuvem", usuario };
  }
  async function sair() { if (sb) await sb.auth.signOut(); root.location.href = "login.html"; }

  async function carregar(progresso) {
    const T = {};
    if (!configurado) {
      const loc = Object.assign({}, lerLocal(), memoria);
      await Promise.all(TABELAS.map(async t => {
        try { const r = await fetch(`dados/${t}.csv`); T[t] = r.ok ? root.CSV.toObjects(await r.text()) : []; } catch (e) { T[t] = []; }
        baseHash[t] = new Set(T[t].map(r => hashRow(r)));
        (loc[t] || []).forEach(x => T[t].push({ ...x.d, _key: x.h, _manual: true, _by: x.by }));
        if (progresso) progresso(t);
      }));
      return T;
    }
    for (const t of TABELAS) {
      T[t] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await sb.from(pg(t)).select("*").order("id").range(de, de + 999);
        if (error) throw new Error(`${pg(t)}: ${error.message}`);
        data.forEach(r => {
          const o = {}; Object.keys(r).forEach(k => { if (!CTRL.includes(k)) o[k] = paraTexto(r[k]); });
          T[t].push({ ...o, _id: r.id, _by: r.lancado_por, _origem: r.origem, _manual: r.origem === "TELA" });
        });
        if (data.length < 1000) break;
      }
      if (progresso) progresso(t);
    }
    return T;
  }

  // adiciona vários registros; devolve quantos entraram e quantos já existiam (duplicados)
  async function adicionar(tabela, linhas, origem) {
    if (origem !== "importacao" && !nome) throw new Error('Escolha "Seu nome" no topo da tela de Lançamentos antes de salvar.');
    const quem = origem === "importacao" ? usuario : nome, por = (origem === "importacao" ? "importação: " : "") + quem;
    const regs = linhas.map(d => { const c = {}; Object.keys(d).filter(k => !k.startsWith("_")).forEach(k => { c[k] = d[k]; }); return { tabela, d: c, hash: hashRow(c), criado_por: por }; });
    if (!configurado) {
      const loc = lerLocal(); const base = loc[tabela] || [], vistos = new Set([...(baseHash[tabela] || []), ...base.map(x => x.h)]); let novos = 0;
      regs.forEach(r => { if (!vistos.has(r.hash)) { vistos.add(r.hash); base.push({ d: r.d, h: r.hash, by: por }); novos++; } });
      loc[tabela] = base; memoria[tabela] = base; gravarLocal(loc); return { inseridas: novos, duplicadas: regs.length - novos };
    }
    let novos = 0;
    for (let i = 0; i < regs.length; i += 400) {
      const lote = regs.slice(i, i + 400).map(r => {
        const o = {}; Object.keys(r.d).forEach(k => { o[k] = paraBanco(r.d[k]); });
        return { ...o, hash: r.hash, origem: origem === "importacao" ? "IMPORTACAO" : "TELA", lancado_por: quem };
      });
      const { data, error } = await sb.from(pg(tabela)).upsert(lote, { onConflict: "hash", ignoreDuplicates: true }).select("id");
      if (error) throw new Error(error.message); novos += data.length; lote.forEach(r => meus.add(r.hash));
    }
    return { inseridas: novos, duplicadas: regs.length - novos };
  }
  // Onda 3 (boletim por foto): igual ao adicionar() manual, mas marca assistido_ia = true. O hash é o mesmo da linha digitada,
  // então uma linha lida da foto e a mesma linha digitada não entram duas vezes. Sem banco (demonstração), grava como o adicionar().
  async function adicionarAssistido(tabela, linhas) {
    if (!configurado) return adicionar(tabela, linhas, "manual");
    if (!nome) throw new Error('Escolha "Seu nome" no topo da tela de Lançamentos antes de gravar.');
    let novos = 0; const regs = linhas.map(d => { const c = {}; Object.keys(d).filter(k => !k.startsWith("_")).forEach(k => { c[k] = d[k]; }); return { c, hash: hashRow(c) }; });
    for (let i = 0; i < regs.length; i += 400) {
      const lote = regs.slice(i, i + 400).map(r => { const o = {}; Object.keys(r.c).forEach(k => { o[k] = paraBanco(r.c[k]); }); return { ...o, hash: r.hash, origem: "TELA", lancado_por: nome, assistido_ia: true }; });
      const { data, error } = await sb.from(pg(tabela)).upsert(lote, { onConflict: "hash", ignoreDuplicates: true }).select("id");
      if (error) throw new Error(error.message); novos += data.length; lote.forEach(r => meus.add(r.hash));
    }
    return { inseridas: novos, duplicadas: regs.length - novos };
  }
  async function remover(tabela, linha) {
    if (!configurado) {
      const loc = lerLocal(); loc[tabela] = (loc[tabela] || []).filter(x => x.h !== linha._key); memoria[tabela] = loc[tabela]; gravarLocal(loc); return;
    }
    const { error } = await sb.from(pg(tabela)).delete().eq("id", linha._id); if (error) throw new Error(error.message);
  }
  // Tempo real (supabase/realtime.sql): avisa cada inserção/remoção no schema pcp. "meus" guarda o que esta aba gravou, para não avisar a si mesma.
  const meus = new Set();
  function assinar(aoMudar) {
    if (!configurado || !sb) return null;
    return sb.channel("pcp-lancamentos")
      .on("postgres_changes", { event: "INSERT", schema: SCHEMA }, p => aoMudar({ tipo: "INSERT", tabela: p.table, por: p.new && p.new.lancado_por, meu: !!(p.new && meus.has(p.new.hash)) }))
      .on("postgres_changes", { event: "DELETE", schema: SCHEMA }, p => aoMudar({ tipo: "DELETE", tabela: p.table }))
      .subscribe();
  }
  async function dadosDoRepositorio(t) { const r = await fetch(`dados/${t}.csv`); return r.ok ? root.CSV.toObjects(await r.text()) : []; }

  root.Store = { TABELAS, configurado, iniciar, sair, carregar, adicionar, adicionarAssistido, remover, dadosDoRepositorio, hashRow, get usuario() { return usuario; }, get client() { return sb; },
    assinar, EQUIPE, get nome() { return nome; }, set nome(n) { n = String(n || "").normalize("NFC"); nome = EQUIPE.includes(n) ? n : ""; try { localStorage.setItem(LS_NOME, nome); } catch (e) { /* sem storage: vale só nesta aba */ } } };
})(window);

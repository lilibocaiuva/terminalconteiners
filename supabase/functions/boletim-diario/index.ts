// Edge Function "boletim-diario" (onda 3, item 3, 26/11/2026).
// - Chamada pelo pg_cron todo dia útil às 7h de Brasília (supabase/boletim-diario.sql) ou à mão (POST {}).
// - Lê as tabelas do schema pcp com a service_role (variável de ambiente padrão do Supabase, nunca sai do servidor),
//   monta o boletim com o calc.js DO SITE PUBLICADO (baixado de lumeconsultoria.vercel.app/js/calc.js a cada execução; reserva: GitHub main),
//   sem reescrever nem copiar fórmula, e grava em pcp.boletim_diario.
// - E-mail: só se existirem os secrets RESEND_API_KEY e RESEND_TO (opcional RESEND_FROM). Sem eles, segue sem erro. No máximo um e-mail por dia.
// - verify_jwt desligado: a chamada não leva chave; a função só recalcula o boletim do dia (idempotente).
import { createClient } from "npm:@supabase/supabase-js@2";
import "./boletim.js"; // define globalThis.BOLETIM

const CONTROLE = { // = config.js CONTROLE (números de controle do dossiê)
  "2026-11-06": { linhasMdo: 459, hh: 38667.4, custo: 9107934.43, pedidos: 112 },
  "2026-11-13": { hh: 42194.4, custo: 10055668.57 },
};
const TABELAS = ["01_projeto_parametros", "02_eap", "03_atividades", "04_dependencias", "05_funcoes_mao_de_obra", "06_equipamentos", "07_atividade_recursos", "08_materiais",
  "09_atividade_materiais", "10_fornecedores", "11_calendario", "12_orcamento_linha_de_base", "13_layout_zonas", "14_fluxo_zonas", "15_rdo_mao_de_obra", "16_rdo_producao",
  "17_equipamentos_apontamento", "18_compras_pedidos", "19_estoque_movimentos", "20_custos_apropriados", "21_plano_semanal", "22_restricoes", "23_inspecoes_qualidade",
  "24_ocorrencias_seguranca", "25_demanda_historica", "26_processo_postos", "27_producao_apontamento", "28_manutencao_os", "29_pontos_logisticos", "30_localizacao_fatores"];
const CTRL = ["id", "origem", "lancado_por", "lancado_em", "hash", "assistido_ia"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { ...CORS, "Content-Type": "application/json" } });
// carrega o calc.js do site num objeto isolado (o calc.js é UMD: escreve PCP no "window" que recebe)
const FONTES_CALC = [(Deno.env.get("SITE_URL") || "https://lumeconsultoria.vercel.app") + "/js/calc.js", "https://raw.githubusercontent.com/lilibocaiuva/terminalconteiners/main/wwwroot/js/calc.js"];
async function carregarCalc() {
  for (const u of FONTES_CALC) {
    try { const r = await fetch(u); if (!r.ok) continue; const ctx: Record<string, unknown> = {}; new Function("window", "module", await r.text())(ctx, undefined); if (ctx.PCP) return { PCP: ctx.PCP, fonte: u }; } catch { /* tenta a próxima */ }
  }
  throw new Error("não consegui baixar o calc.js do site nem do GitHub");
}
const hojeBrasilia = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "pcp" }, auth: { persistSession: false } });
  try {
    const T: Record<string, Record<string, string>[]> = {};
    for (const t of TABELAS) {
      T[t] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await sb.from(t.slice(3)).select("*").order("id").range(de, de + 999);
        if (error) throw new Error(`${t}: ${error.message}`);
        // deno-lint-ignore no-explicit-any
        (data as any[]).forEach((r) => { const o: Record<string, string> = {}; for (const k in r) if (!CTRL.includes(k)) o[k] = r[k] == null ? "" : String(r[k]); T[t].push(o); });
        if (data.length < 1000) break;
      }
    }
    // deno-lint-ignore no-explicit-any
    const g = globalThis as any;
    const calc = await carregarCalc();
    const b = g.BOLETIM.montar(calc.PCP, T, hojeBrasilia(), CONTROLE);
    b.resumo.fonte.calc = calc.fonte;
    const { data: antes } = await sb.from("boletim_diario").select("email_enviado").eq("data", b.data).maybeSingle();
    const { error: e1 } = await sb.from("boletim_diario").upsert({ data: b.data, dados_ate: b.dados_ate, resumo: b.resumo, texto: b.texto, gerado_em: new Date().toISOString(), email_enviado: antes?.email_enviado ?? false }, { onConflict: "data" });
    if (e1) throw new Error(e1.message);

    // e-mail opcional (Resend)
    let email = "sem RESEND_API_KEY: e-mail não configurado";
    const chave = Deno.env.get("RESEND_API_KEY"), para = Deno.env.get("RESEND_TO");
    if (chave && para && !antes?.email_enviado) {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: Deno.env.get("RESEND_FROM") || "Lume PCP <onboarding@resend.dev>", to: para.split(",").map((s) => s.trim()), subject: `Boletim do PCP · ${b.data.split("-").reverse().join("/")}`, text: b.texto + "\n\nhttps://lumeconsultoria.vercel.app" }),
      });
      email = r.ok ? "enviado" : `falhou (${r.status})`;
      if (r.ok) await sb.from("boletim_diario").update({ email_enviado: true }).eq("data", b.data);
    } else if (chave && para) email = "já enviado hoje";
    return json({ ok: true, data: b.data, dados_ate: b.dados_ate, email, texto: b.texto });
  } catch (e) {
    return json({ erro: "Falha ao gerar o boletim: " + (e instanceof Error ? e.message : String(e)) }, 500);
  }
});

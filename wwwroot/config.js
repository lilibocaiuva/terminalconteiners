// Configuração do sistema (sem segredos). As chaves do Supabase vêm de env.js.
window.CFG = {
  SUPABASE_URL: (window.ENV || {}).SUPABASE_URL || "",
  SUPABASE_KEY: (window.ENV || {}).SUPABASE_KEY || "",
  SUPABASE_SCHEMA: "pcp",           // schema próprio dentro do projeto Supabase compartilhado (public = LifeOS, ceramica = ENGN62)
  DATA_STATUS: "2026-11-13",          // data de status do trabalho (fim da semana de campo)
  // Números de controle do dossiê (seção 5), por data de status. Custo = custo direto (sem a categoria INDIRETO).
  CONTROLE: {
    "2026-11-06": { linhasMdo: 459, hh: 38667.4, custo: 9107934.43, pedidos: 112 },
    "2026-11-13": { hh: 42194.4, custo: 10055668.57 }
  },
  // Parâmetros da regra de data-limite de pedido (D12): margem de segurança em dias úteis
  MARGEM_DU: 5, MARGEM_F03_DU: 10, ALERTA_DU: 10
};

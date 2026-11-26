-- Onda 3, item 1 (26/11/2026): marca os lançamentos que vieram do "Ler boletim por foto".
-- Idempotente e sem drop: só acrescenta a coluna assistido_ia (padrão false) nas tabelas que recebem lançamento pela tela (15 a 24).
-- O resto das regras (RLS, hash, auditoria, tempo real) continua igual: a linha ainda é revisada e gravada por um integrante, com o nome dele em lancado_por.
do $$ declare t text; begin
  foreach t in array array['rdo_mao_de_obra','rdo_producao','equipamentos_apontamento','compras_pedidos','estoque_movimentos',
                           'custos_apropriados','plano_semanal','restricoes','inspecoes_qualidade','ocorrencias_seguranca'] loop
    execute format('alter table pcp.%I add column if not exists assistido_ia boolean not null default false', t);
    execute format('comment on column pcp.%I.assistido_ia is %L', t, 'true = valores lidos de foto pela IA (ler-boletim) e revisados por quem gravou');
  end loop;
end $$;

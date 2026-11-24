-- Liga o RLS em todas as tabelas do schema pcp: só quem tem login (authenticated) lê, lança e remove.
-- Rode ANTES de expor o schema pcp em Project Settings > Data API > Exposed schemas.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'pcp' loop
    execute format('alter table pcp.%I enable row level security', t);
    execute format('drop policy if exists logado_le on pcp.%I', t);
    execute format('drop policy if exists logado_lanca on pcp.%I', t);
    execute format('drop policy if exists logado_remove on pcp.%I', t);
    execute format('create policy logado_le on pcp.%I for select to authenticated using (true)', t);
    execute format('create policy logado_lanca on pcp.%I for insert to authenticated with check (true)', t);
    execute format('create policy logado_remove on pcp.%I for delete to authenticated using (true)', t);
  end loop;
end $$;

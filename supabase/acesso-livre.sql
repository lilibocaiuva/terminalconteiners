-- Acesso sem login ao schema pcp (decisão do grupo em 24/11/2026: o sistema abre para qualquer pessoa, sem e-mail e senha).
-- Não cria nem apaga tabelas. Mantém as políticas de supabase/rls.sql (authenticated) e acrescenta o papel anon:
--   anon lê tudo e lança em todas as tabelas;
--   anon só apaga linhas lançadas pela tela (origem = 'TELA'); a base importada (IMPORTACAO) não pode ser apagada por quem não tem login.
grant usage on schema pcp to anon;
grant select, insert, delete on all tables in schema pcp to anon;
grant usage, select on all sequences in schema pcp to anon;
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'pcp' loop
    execute format('drop policy if exists livre_le on pcp.%I', t);
    execute format('drop policy if exists livre_lanca on pcp.%I', t);
    execute format('drop policy if exists livre_remove_tela on pcp.%I', t);
    execute format('create policy livre_le on pcp.%I for select to anon using (true)', t);
    execute format('create policy livre_lanca on pcp.%I for insert to anon with check (true)', t);
    if exists (select 1 from information_schema.columns where table_schema = 'pcp' and table_name = t and column_name = 'origem') then
      execute format('create policy livre_remove_tela on pcp.%I for delete to anon using (origem = %L)', t, 'TELA');
    end if;
  end loop;
end $$;

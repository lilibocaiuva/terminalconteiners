-- Supabase Realtime no schema pcp (25/11/2026): o site recebe na hora cada lançamento feito por outro integrante.
-- Só acrescenta as tabelas do pcp à publicação supabase_realtime; não cria nem apaga tabelas e não mexe em public/ceramica.
-- O Realtime respeita o RLS: anon recebe os eventos porque a política livre_le permite ler.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'pcp' and tablename <> 'dicionario_campos' loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'pcp' and tablename = t) then
      execute format('alter publication supabase_realtime add table pcp.%I', t);
    end if;
  end loop;
end $$;

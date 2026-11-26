-- Quem lança sem login tem de se identificar (25/11/2026). Substitui a política livre_lanca de supabase/acesso-livre.sql.
-- anon só insere linhas digitadas pela tela (origem = 'TELA') com lancado_por igual a um dos 6 integrantes do G4.
-- Não cria nem apaga tabelas. A leitura (livre_le) e a remoção só de linhas da tela (livre_remove_tela) continuam iguais.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'pcp' loop
    execute format('drop policy if exists livre_lanca on pcp.%I', t);
    if exists (select 1 from information_schema.columns where table_schema = 'pcp' and table_name = t and column_name = 'origem') then
      execute format($p$create policy livre_lanca on pcp.%I for insert to anon
        with check (origem = 'TELA' and lancado_por = any (array['Caíque','Daniele','Jorge','Lígia','Lívia','Luma']))$p$, t);
    end if;
  end loop;
end $$;

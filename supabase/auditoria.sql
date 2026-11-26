-- Auditoria do schema pcp (26/11/2026, J31). Idempotente: pode rodar de novo sem efeito colateral. Não apaga nenhuma tabela.
-- Registra cada inserção e remoção em qualquer tabela do pcp: quando, tabela, operação, quem lançou, id do registro e a linha inteira (jsonb).
-- Leitura liberada para anon (tela "Histórico"); escrita SÓ pelo gatilho (função security definer). A tabela fica fora do Realtime.

create table if not exists pcp.auditoria (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  tabela text not null,
  operacao text not null check (operacao in ('INSERT', 'DELETE')),
  lancado_por text,
  id_registro bigint,
  dados jsonb
);
comment on table pcp.auditoria is 'Histórico de inserções e remoções nas tabelas do pcp (gatilho pcp.registrar_auditoria).';
create index if not exists auditoria_quando_idx on pcp.auditoria (quando desc);

alter table pcp.auditoria enable row level security;
drop policy if exists auditoria_le on pcp.auditoria;
create policy auditoria_le on pcp.auditoria for select to anon, authenticated using (true);
revoke all on pcp.auditoria from anon, authenticated;
grant select on pcp.auditoria to anon, authenticated;

create or replace function pcp.registrar_auditoria() returns trigger
language plpgsql security definer set search_path = pcp, pg_temp as $$
declare linha jsonb;
begin
  linha := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  insert into pcp.auditoria (tabela, operacao, lancado_por, id_registro, dados)
  values (tg_table_name, tg_op, linha ->> 'lancado_por', nullif(linha ->> 'id', '')::bigint, linha);
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function pcp.registrar_auditoria() from public, anon, authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'pcp' and tablename <> 'auditoria' loop
    execute format('drop trigger if exists auditoria_trg on pcp.%I', t);
    execute format('create trigger auditoria_trg after insert or delete on pcp.%I for each row execute function pcp.registrar_auditoria()', t);
  end loop;
end $$;

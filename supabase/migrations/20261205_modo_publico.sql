-- Modo público (05/12/2026) · branch modo-publico
-- O QUE FAZ
--   1. Visitante sem login (papel anon) passa a SÓ LER o schema pcp: perde INSERT, UPDATE e DELETE em todas as tabelas (SELECT continua).
--      Vale também para tabelas criadas depois (default privileges).
--   2. Cria pcp.copiloto_uso (data, ip_hash, contagem): contador diário do Copiloto. RLS ligado e nenhuma política:
--      anon e authenticated não leem nem gravam; só a função do servidor (service_role) usa.
--   3. Cria pcp.copiloto_consumir(...): soma 1 pergunta de forma atômica e diz se passou do limite (5 por IP, 100 no total por dia).
--      Só a service_role pode executar.
-- COMO RODAR: SQL Editor do Supabase, uma vez. Pode rodar de novo sem problema (idempotente). Não apaga tabela nem dado.
-- EFEITO COLATERAL: depois disto, ninguém lança pelo site sem login (o site já está em modo demonstração, que não grava).
--   Para voltar a lançar pelo site: ver o bloco "DESFAZER" no fim (comentado).
-- NUNCA rode supabase/schema.sql (começa com drop).

begin;

-- 1. anon só lê o schema pcp
revoke insert, update, delete, truncate on all tables in schema pcp from anon;
grant select on all tables in schema pcp to anon;
alter default privileges in schema pcp revoke insert, update, delete, truncate on tables from anon;

-- 2. contador diário do Copiloto (guarda o hash do IP, nunca o IP)
create table if not exists pcp.copiloto_uso (
  data      date    not null,
  ip_hash   text    not null,  -- SHA-256 (com sal) do IP; '*' = total do dia
  contagem  integer not null default 0 check (contagem >= 0),
  primary key (data, ip_hash)
);
alter table pcp.copiloto_uso enable row level security;
-- sem políticas de propósito: com RLS ligado e nenhuma política, anon e authenticated não veem nada
revoke all on table pcp.copiloto_uso from anon, authenticated, public;
grant select, insert, update, delete on table pcp.copiloto_uso to service_role;

-- 3. consome uma pergunta (atômico: upsert com trava de linha)
create or replace function pcp.copiloto_consumir(p_ip_hash text, p_limite_ip integer default 5, p_limite_geral integer default 100)
returns table (ok boolean, motivo text, usadas_ip integer, usadas_geral integer)
language plpgsql
security definer
set search_path = pcp, pg_temp
as $$
declare
  d  date := (now() at time zone 'America/Bahia')::date;
  ni integer;
  ng integer;
begin
  if p_ip_hash is null or length(p_ip_hash) < 16 or p_ip_hash = '*' then
    raise exception 'ip_hash inválido';
  end if;
  insert into pcp.copiloto_uso as u (data, ip_hash, contagem) values (d, '*', 0), (d, p_ip_hash, 0)
    on conflict (data, ip_hash) do nothing;
  -- trava as duas linhas do dia (total primeiro, sempre na mesma ordem)
  select contagem into ng from pcp.copiloto_uso where data = d and ip_hash = '*' for update;
  select contagem into ni from pcp.copiloto_uso where data = d and ip_hash = p_ip_hash for update;
  if ni >= p_limite_ip then return query select false, 'ip'::text, ni, ng; return; end if;
  if ng >= p_limite_geral then return query select false, 'geral'::text, ni, ng; return; end if;
  update pcp.copiloto_uso set contagem = contagem + 1 where data = d and ip_hash in ('*', p_ip_hash);
  return query select true, null::text, ni + 1, ng + 1;
end;
$$;
revoke all on function pcp.copiloto_consumir(text, integer, integer) from public, anon, authenticated;
grant execute on function pcp.copiloto_consumir(text, integer, integer) to service_role;

commit;

-- CONFERIR (rode depois, deve dar false, false, true):
--   select has_table_privilege('anon', 'pcp.rdo_mao_de_obra', 'INSERT'),
--          has_table_privilege('anon', 'pcp.copiloto_uso', 'SELECT'),
--          has_table_privilege('anon', 'pcp.rdo_mao_de_obra', 'SELECT');

-- DESFAZER o item 1 (só se a equipe precisar lançar de novo pelo site sem login; as políticas de RLS antigas continuam valendo):
--   grant insert, delete on all tables in schema pcp to anon;

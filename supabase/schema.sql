-- Rode no SQL Editor do Supabase (uma vez). Uma tabela guarda os 30 arquivos do dossiê:
-- `tabela` = nome do CSV sem extensão (ex.: 15_rdo_mao_de_obra) e `d` = a linha em JSON, com as colunas do próprio CSV.
create table if not exists dados (
  id bigint generated always as identity primary key,
  tabela text not null,
  d jsonb not null,
  hash text not null,                 -- assinatura da linha: impede lançar/importar a mesma linha duas vezes
  criado_por text,
  criado_em timestamptz default now()
);
create unique index if not exists dados_hash_uq on dados (tabela, hash);
create index if not exists dados_tabela_ix on dados (tabela);

alter table dados enable row level security;
drop policy if exists logado_acessa on dados;
create policy logado_acessa on dados for all to authenticated using (true) with check (true);

-- Depois: Authentication > Users > Add user (e-mail + senha de cada integrante do grupo).
-- Primeiro acesso: no sistema, Importar CSV > "Carregar dados tratados do repositório".

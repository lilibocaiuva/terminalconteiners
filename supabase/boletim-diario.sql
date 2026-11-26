-- Onda 3, item 3 (26/11/2026): boletim diário automático. Idempotente e sem drop de tabela.
-- 1) tabela pcp.boletim_diario (um boletim por dia; a Edge Function boletim-diario grava com a service_role, que fica só no servidor);
-- 2) leitura liberada para anon (o sino do site lê daqui); ninguém escreve pela tela;
-- 3) agendamento: pg_cron + pg_net chamam a função todo dia útil às 7h de Brasília (10h UTC). A função não usa chave na chamada (verify_jwt desligado):
--    ela só recalcula e regrava o boletim do dia, e o e-mail (se houver RESEND_API_KEY) sai no máximo uma vez por dia.

create table if not exists pcp.boletim_diario (
  id bigint generated always as identity primary key,
  data date not null unique,
  gerado_em timestamptz not null default now(),
  dados_ate date,
  resumo jsonb not null,
  texto text not null,
  email_enviado boolean not null default false
);
comment on table pcp.boletim_diario is 'Boletim diário automático (Edge Function boletim-diario, calc.js do site). Leitura pública; escrita só da função.';

alter table pcp.boletim_diario enable row level security;
drop policy if exists boletim_le on pcp.boletim_diario;
create policy boletim_le on pcp.boletim_diario for select to anon, authenticated using (true);
revoke all on pcp.boletim_diario from anon, authenticated;
grant select on pcp.boletim_diario to anon, authenticated;
grant select, insert, update on pcp.boletim_diario to service_role; -- a função grava com a service_role (J39: sem este grant deu "permission denied")

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- agenda (refaz se já existir com o mesmo nome)
do $$ begin
  if exists (select 1 from cron.job where jobname = 'pcp-boletim-diario') then perform cron.unschedule('pcp-boletim-diario'); end if;
  perform cron.schedule('pcp-boletim-diario', '0 10 * * 1-5',
    $cmd$ select net.http_post(url := 'https://cpdyuzowbluqxracbsyn.supabase.co/functions/v1/boletim-diario',
                              headers := '{"Content-Type": "application/json"}'::jsonb, body := '{"origem": "cron"}'::jsonb, timeout_milliseconds := 60000) $cmd$);
end $$;

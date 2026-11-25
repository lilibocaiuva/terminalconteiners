import csv,sys,os,collections
d=sys.argv[1]; out=sys.argv[2]
dic=collections.OrderedDict()
for r in csv.DictReader(open(f"{d}/dic_campos.csv",encoding="utf-8")):
    dic.setdefault(r["tabela"],[]).append(r)
tit={r["tabela"]:r for r in csv.DictReader(open(f"{d}/dic_tabelas.csv",encoding="utf-8"))}
T={"data":"date","inteiro":"numeric","número":"numeric"}
L=["-- Sistema de PCP · Grupo 4 · Terminal Baía Norte (ENG037 UFBA 2026.2)",
"-- Gerado por scripts/gerar_schema.py a partir de dados/dic_campos.csv. Uma tabela por CSV do dossiê, no schema pcp.",
"-- Colunas de controle em todas: id, origem (IMPORTACAO = veio do CSV; TELA = digitado no sistema), lancado_por, lancado_em, hash (impede a mesma linha duas vezes).",
"drop schema if exists pcp cascade;","create schema pcp;",
"comment on schema pcp is 'ENG037 PCP G4 Terminal Baia Norte - separado dos schemas public (LifeOS) e ceramica (ENGN62)';",""]
mapa={}
for t,cols in dic.items():
    nome=t.split("_",1)[1]; mapa[t]=nome
    hdr=open(f"{d}/{t}.csv",encoding="utf-8").readline().strip().split(",")
    names=[c["campo"] for c in cols]
    if hdr!=names: print("DIVERGE",t,set(hdr)^set(names),file=sys.stderr)
    L.append(f"create table pcp.{nome} (\n  id bigint generated always as identity primary key,")
    for c in cols:
        L.append(f"  {c['campo']} {T.get(c['tipo'],'text')},")
    L.append("  origem text not null default 'IMPORTACAO' check (origem in ('IMPORTACAO','TELA')),\n  lancado_por text,\n  lancado_em timestamptz not null default now(),\n  hash text not null unique\n);")
    desc=(tit[t]["titulo"]+" - "+tit[t]["descricao"]).replace("'","''")
    L.append(f"comment on table pcp.{nome} is '{t}: {desc}';")
    for c in cols:
        cd=(c['descricao']+(" ["+c['unidade']+"]" if c['unidade'] not in ("—","") else "")).replace("'","''")
        L.append(f"comment on column pcp.{nome}.{c['campo']} is '{cd}';")
    L.append("")
L+=["create table pcp.dicionario_campos (tabela text, campo text, tipo text, unidade text, descricao text, dominio_e_observacoes text);",
"comment on table pcp.dicionario_campos is 'Dicionario de dados do dossie (dic_campos)';","",
"grant usage on schema pcp to anon, authenticated, service_role;",
"grant select, insert, delete on all tables in schema pcp to authenticated;",
"grant all on all tables in schema pcp to service_role;",
"grant usage, select on all sequences in schema pcp to authenticated, service_role;",
"-- RLS: ver supabase/rls.sql (ligar antes de expor o schema na Data API)."]
open(out,"w",encoding="utf-8").write("\n".join(L)+"\n")
import json; json.dump(mapa,open(os.path.join(os.path.dirname(out),"mapa.json"),"w"),indent=1)
print(len(dic),"tabelas", sum(len(v) for v in dic.values()),"campos", os.path.getsize(out),"bytes")

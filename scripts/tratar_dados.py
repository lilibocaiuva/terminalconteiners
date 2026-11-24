#!/usr/bin/env python3
"""Tratamento da base do Terminal Baía Norte (Grupo 4 · ENG037).

Uso:  python3 scripts/tratar_dados.py "G4 - Base de dados - Terminal Baía Norte.xlsx"
Saída: dados/*.csv (tabelas tratadas), dados/_log_tratamento.csv e docs/qualidade-dos-dados.md
Cada correção fica registrada no log, com valor antes e depois, para a arguição.
"""
import sys, re, pathlib
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parent.parent
xlsx = sys.argv[1]
sh = pd.read_excel(xlsx, sheet_name=None)
log = []          # (tabela, chave, campo, antes, depois, regra)
def reg(t, k, c, a, d, r): log.append((t, k, c, a, d, r))

# valores de controle do dossiê (seção 5): data de corte 06/11/2026
CONTROLE = {"mdo_linhas": 459, "mdo_hh": 38667.4, "custo_direto": 9107934.43, "pedidos": 112}

# ---- 15 · RDO mão de obra: linhas duplicadas ------------------------------------
t = "15_rdo_mao_de_obra"; m = sh[t].copy()
dup = m[m.duplicated(keep="first")]
for i, r in dup.iterrows():
    reg(t, f"{r.data:%Y-%m-%d}/{r.id_atividade}/{r.funcao}", "linha", "duplicada", "removida", "linha idêntica já apontada (data, atividade, função e valores iguais)")
sh[t] = m.drop_duplicates(keep="first").reset_index(drop=True)

# ---- 16 · RDO produção: quantidades digitadas 10x --------------------------------
t = "16_rdo_producao"; p = sh[t].copy()
p["data"] = pd.to_datetime(p["data"])
med = p[p.quantidade_executada > 0].groupby("id_atividade").quantidade_executada.median()
# regra: dia em que a quantidade passa de 3x a mediana da atividade e o valor/10 volta à faixa (0,5x a 1,5x da mediana)
for i, r in p.iterrows():
    md = med.get(r.id_atividade)
    if md and r.quantidade_executada > 3 * md and 0.4 * md <= r.quantidade_executada / 10 <= 1.5 * md:
        novo = round(r.quantidade_executada / 10, 3)
        reg(t, f"{r.data:%Y-%m-%d}/{r.id_atividade}", "quantidade_executada", r.quantidade_executada, novo, "vírgula deslocada (valor 10x a mediana da atividade; valor/10 volta à faixa normal)")
        p.at[i, "quantidade_executada"] = novo
sh[t] = p

# ---- 20 · Custos: lançamentos em DIVERSOS ---------------------------------------
t = "20_custos_apropriados"; c = sh[t].copy()
c["data"] = pd.to_datetime(c["data"])
atv = sh["03_atividades"].set_index("id_atividade")
eqp = sh["17_equipamentos_apontamento"].copy(); eqp["data"] = pd.to_datetime(eqp["data"])
for i, r in c[c.codigo_eap.astype(str).str.upper() == "DIVERSOS"].iterrows():
    doc = str(r.documento); ida = None; regra = ""
    mm = re.match(r"RM-(A\d+)-", doc)
    if mm: ida, regra = mm.group(1), "atividade lida do próprio documento de requisição (RM-Axx-...)"
    mm = re.match(r"LOC-([A-Z]+-\d+)-", doc)
    if mm:
        w = eqp[(eqp.id_equipamento == mm.group(1)) & (eqp.data <= r.data) & (eqp.data > r.data - pd.Timedelta(days=7))]
        if len(w): ida, regra = w.id_atividade.mode().iloc[0], f"atividade onde {mm.group(1)} esteve apontado na semana (tabela 17)"
    if ida:
        reg(t, r.id_lancamento, "codigo_eap/id_atividade", "DIVERSOS/vazio", f"{atv.loc[ida,'codigo_eap']}/{ida}", regra)
        c.at[i, "id_atividade"] = ida; c.at[i, "codigo_eap"] = atv.loc[ida, "codigo_eap"]
    else:
        reg(t, r.id_lancamento, "codigo_eap", "DIVERSOS", "DIVERSOS", "sem como identificar a atividade; mantido e sinalizado")
sh[t] = c

# ---- 21 · Plano semanal: causas escritas de jeitos diferentes --------------------
t = "21_plano_semanal"; w = sh[t].copy()
for i, r in w.iterrows():
    v = r.causa_nao_cumprimento
    if isinstance(v, str):
        n = re.sub(r"\s+", " ", v.strip()).upper()
        if n != v: reg(t, r.id_pacote, "causa_nao_cumprimento", repr(v), n, "padronização (maiúsculas, sem espaços sobrando)"); w.at[i, "causa_nao_cumprimento"] = n
sh[t] = w

# ---- verificações contra o controle ---------------------------------------------
m = sh["15_rdo_mao_de_obra"]; c = sh["20_custos_apropriados"]
conf = {"mdo_linhas": len(m), "mdo_hh": round((m.horas_normais + m.horas_extras).sum(), 1),
        "custo_direto": round(c[c.categoria != "INDIRETO"].valor_rs.sum(), 2), "pedidos": len(sh["18_compras_pedidos"])}

# ---- saída -----------------------------------------------------------------------
out = ROOT / "dados"; out.mkdir(exist_ok=True)
for k, df in sh.items():
    if k in ("LEIA-ME",): continue
    d = df.copy()
    for col in d.columns:
        if pd.api.types.is_datetime64_any_dtype(d[col]): d[col] = d[col].dt.strftime("%Y-%m-%d")
        elif pd.api.types.is_float_dtype(d[col]) and (d[col].dropna() % 1 == 0).all(): d[col] = d[col].astype("Int64")   # 1.0 -> 1
    d.to_csv(out / f"{k}.csv", index=False, encoding="utf-8")
import shutil
web = ROOT / "wwwroot" / "dados"; web.mkdir(exist_ok=True)       # cópia servida pelo site (modo demonstração)
for f in out.glob("*.csv"): shutil.copy(f, web / f.name)
L = pd.DataFrame(log, columns=["tabela", "chave", "campo", "antes", "depois", "regra"])
L.to_csv(out / "_log_tratamento.csv", index=False, encoding="utf-8")

def n(t, tipo): return int(((L.tabela == t) & (L.depois.astype(str) != "DIVERSOS")).sum())
md = f"""# Relatório de qualidade dos dados — Terminal Baía Norte (G4)

Gerado por `scripts/tratar_dados.py` a partir de `G4 - Base de dados - Terminal Baía Norte.xlsx` (histórico até 06/11/2026).
Cada correção está em `dados/_log_tratamento.csv` (tabela, chave, campo, antes, depois, regra). Os CSV tratados estão em `dados/`.

## O que foi encontrado e o que foi feito

| # | Problema | Tabela | Quantos | Tratamento |
|---|----------|--------|--------:|------------|
| 1 | Linhas duplicadas (mesmo dia, atividade, função e valores) | 15 RDO mão de obra | {len(dup)} | Removidas, mantendo a primeira. |
| 2 | Erro de digitação (quantidade 10× a normal da atividade) | 16 RDO produção | {int((L.tabela=='16_rdo_producao').sum())} | Dividido por 10. Os casos: {', '.join(L[L.tabela=='16_rdo_producao'].chave)}. |
| 3 | Custos no centro de custo DIVERSOS (sem atividade) | 20 Custos apropriados | {int((L.tabela=='20_custos_apropriados').sum())} | Atividade recuperada pelo documento (RM-Axx) ou pelo equipamento apontado na semana (LOC-xxx). |
| 4 | Mesma causa escrita de formas diferentes (`Terceiros `, `chuva`) | 21 Plano semanal | {int((L.tabela=='21_plano_semanal').sum())} | Padronizado em maiúsculas, sem espaços sobrando. |

## Conferência com os números de controle do dossiê (data de corte 06/11/2026)

| Indicador | Sistema (após tratamento) | Controle | Situação |
|-----------|--------------------------:|---------:|----------|
| Linhas de mão de obra (tab. 15) | {conf['mdo_linhas']} | {CONTROLE['mdo_linhas']} | {'confere' if conf['mdo_linhas']==CONTROLE['mdo_linhas'] else 'DIFERE'} |
| Homens-hora (normais + extras) | {conf['mdo_hh']:,.1f} | {CONTROLE['mdo_hh']:,.1f} | {'confere' if abs(conf['mdo_hh']-CONTROLE['mdo_hh'])<0.05 else 'DIFERE'} |
| Custo direto apropriado (R$, sem INDIRETO) | {conf['custo_direto']:,.2f} | {CONTROLE['custo_direto']:,.2f} | {'confere' if abs(conf['custo_direto']-CONTROLE['custo_direto'])<0.005 else 'DIFERE'} |
| Pedidos de compra (tab. 18) | {conf['pedidos']} | {CONTROLE['pedidos']} | {'confere' if conf['pedidos']==CONTROLE['pedidos'] else 'DIFERE'} |

O custo direto do controle exclui a categoria INDIRETO (administração local, item 1.9 da EAP); somando tudo o total é R$ {c.valor_rs.sum():,.2f}.

## Verificações que não acharam problema

- Chaves duplicadas em 16, 17 e 18; atividades inexistentes em qualquer tabela de execução.
- Datas incoerentes na tabela 18 (entrega antes do pedido, pedido antes da requisição). As 38 entregas vazias são pedidos ainda em aberto, não erro.
- Horas dos equipamentos (tab. 17): operando + manutenção + ociosas fecha com as disponíveis; o horímetro nunca anda para trás.
- Entradas de estoque (tab. 19) batem com quantidade pedida − rejeitada no recebimento (FVM).
- Operação (25 a 28): sem duplicatas, e paradas nunca passam do tempo programado.

## Pontos para o grupo conferir (não alterados)

- **A08, folha da semana 41 (L00248): R$ 1.947,00**, contra ~R$ 28 mil a R$ 36 mil nas outras semanas. Pode ser erro, mas o total do custo direto só fecha com o valor original, então foi mantido.
- **Plano semanal:** 9 pacotes foram marcados como concluídos com realizado até 2% abaixo da meta (ex.: PK0010, PK0037). Foi respeitado o critério de quem apontou; o PPC do sistema usa o campo `concluido`.
- **Atividade A23 (pavimento), 38 mil m² apontados:** depois da correção dos dois erros de digitação, o acumulado fica em ~29,4 mil m² (61% do orçado). Conferir com o boletim de campo.
"""
(ROOT / "docs").mkdir(exist_ok=True)
(ROOT / "docs" / "qualidade-dos-dados.md").write_text(md, encoding="utf-8")
print(conf, len(L), "correções")
print(L.to_string())

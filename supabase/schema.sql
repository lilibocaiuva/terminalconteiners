-- Sistema de PCP · Grupo 4 · Terminal Baía Norte (ENG037 · UFBA · 2026.2)
-- Uma tabela por CSV do dossiê, no schema pcp (separado de public = LifeOS e ceramica = ENGN62, no mesmo projeto Supabase).
-- Colunas de controle: id, origem (IMPORTACAO = veio do CSV; TELA = digitado no sistema), lancado_por, lancado_em, hash (impede a mesma linha duas vezes).
-- Tipos: datas -> date; quantidades, horas e R$ -> numeric; códigos e ids -> text (conforme dados/dic_campos.csv).

drop schema if exists pcp cascade;
create schema pcp;
create table pcp.projeto_parametros(parametro text,valor text,unidade text,descricao text);
create table pcp.eap(codigo_eap text,nivel numeric,codigo_eap_pai text,descricao text,tipo_item text);
create table pcp.atividades(id_atividade text,codigo_eap text,nome_atividade text,fase text,id_zona text,unidade text,quantidade_orcada numeric,rup_orcada_hh_un numeric,tipo_duracao text,duracao_fixa_du numeric,regime_execucao text,preco_unitario_empreitada_rs numeric,encarregado text,ambiente text,numero_lotes_inspecao numeric);
create table pcp.dependencias(id_atividade_sucessora text,id_atividade_predecessora text,tipo_dependencia text,defasagem_du numeric);
create table pcp.funcoes_mao_de_obra(funcao text,nome_funcao text,custo_hora_rs numeric,adicional_hora_extra_pct numeric);
create table pcp.equipamentos(id_equipamento text,tipo_equipamento text,descricao text,locadora text,ano_fabricacao numeric,diaria_orcada_rs numeric,diaria_contratada_rs numeric,valor_compra_novo_rs numeric,custo_manutencao_mensal_proprio_rs numeric,vida_util_anos numeric,intervalo_preventiva_h numeric);
create table pcp.atividade_recursos(id_atividade text,tipo_recurso text,codigo_recurso text,quantidade numeric);
create table pcp.materiais(id_material text,descricao text,unidade text,categoria text,preco_orcado_rs numeric,lead_time_du numeric,perda_orcada_pct numeric);
create table pcp.atividade_materiais(id_atividade text,id_material text,consumo_por_unidade numeric);
create table pcp.fornecedores(id_fornecedor text,nome_fornecedor text,cidade text,distancia_km numeric,categorias_atendidas text);
create table pcp.calendario(data date,dia_semana text,dia_util numeric,feriado text,semana text,mes text,dia_util_projeto numeric,chuva_mm numeric);
create table pcp.orcamento_linha_de_base(id_atividade text,codigo_eap text,custo_mao_de_obra_rs numeric,custo_subcontrato_rs numeric,custo_material_rs numeric,custo_equipamento_rs numeric,custo_total_rs numeric);
create table pcp.layout_zonas(id_zona text,nome_zona text,tipo_zona text,id_zona_pai text,x_m numeric,y_m numeric,largura_x_m numeric,comprimento_y_m numeric,altura_m numeric);
create table pcp.fluxo_zonas(id_zona_origem text,id_zona_destino text,viagens_dia numeric,meio_transporte text,carga_media_kg numeric);
create table pcp.rdo_mao_de_obra(data date,id_atividade text,funcao text,efetivo_previsto numeric,efetivo_presente numeric,horas_normais numeric,horas_extras numeric);
create table pcp.rdo_producao(data date,id_atividade text,quantidade_executada numeric,ocorrencia text,horas_perdidas_chuva numeric,horas_perdidas_equipamento numeric,horas_paradas_material numeric,hh_retrabalho numeric,observacao text);
create table pcp.equipamentos_apontamento(data date,id_equipamento text,id_atividade text,horas_disponiveis numeric,horas_operando numeric,horas_manutencao_corretiva numeric,horas_manutencao_preventiva numeric,horas_ociosas numeric,numero_falhas numeric,horimetro numeric);
create table pcp.compras_pedidos(id_pedido text,id_material text,id_atividade text,id_fornecedor text,comprador text,tipo_pedido text,data_requisicao date,data_pedido date,data_necessidade_obra date,data_prometida date,data_entrega date,quantidade_pedida numeric,preco_unitario_rs numeric,frete_rs numeric,frete_expresso numeric,quantidade_rejeitada_fvm numeric);
create table pcp.estoque_movimentos(data date,id_material text,tipo_movimento text,quantidade numeric,id_atividade text,id_pedido text,documento text);
create table pcp.custos_apropriados(id_lancamento text,data date,codigo_eap text,id_atividade text,categoria text,valor_rs numeric,documento text,fornecedor text,descricao text);
create table pcp.plano_semanal(id_pacote text,semana text,data_inicio_semana date,id_atividade text,encarregado text,unidade text,meta_quantidade numeric,quantidade_realizada numeric,concluido numeric,causa_nao_cumprimento text);
create table pcp.restricoes(id_restricao text,id_atividade text,tipo_restricao text,responsavel text,data_identificacao date,data_necessaria date,data_remocao date,status text);
create table pcp.inspecoes_qualidade(id_inspecao text,data date,id_atividade text,id_zona text,lote numeric,encarregado text,itens_verificados numeric,itens_reprovados numeric,resultado text,hh_retrabalho_estimado numeric);
create table pcp.ocorrencias_seguranca(id_ocorrencia text,data date,tipo text,id_atividade text,funcao_envolvida text,dias_perdidos numeric,houve_hora_extra_no_dia numeric,chuva_no_dia numeric);
create table pcp.demanda_historica(mes text,familia text,unidade text,demanda numeric,volume_atendido numeric,pedidos_no_prazo_pct numeric,dias_uteis numeric);
create table pcp.processo_postos(id_posto text,sequencia numeric,nome_posto text,id_zona text,tempo_ciclo_padrao_s numeric,recursos_site_atual numeric,recursos_projeto numeric,operadores_por_recurso numeric,disponibilidade_prevista numeric,eficiencia_prevista numeric,qualidade_prevista numeric,investimento_por_recurso_rs numeric);
create table pcp.producao_apontamento(data date,turno numeric,id_posto text,recursos_ativos numeric,tempo_programado_min numeric,parada_planejada_min numeric,parada_nao_planejada_min numeric,setup_min numeric,quantidade_produzida numeric,quantidade_refugada numeric,operadores_previstos numeric,operadores_presentes numeric);
create table pcp.manutencao_os(id_os text,data_abertura date,id_posto text,recurso numeric,tipo_manutencao text,horas_parada numeric,hh_manutencao numeric,custo_pecas_rs numeric,causa text,turno numeric,programada numeric);
create table pcp.pontos_logisticos(id_ponto text,nome_ponto text,tipo_ponto text,x_km numeric,y_km numeric,volume_t_mes numeric,custo_frete_rs_t_km numeric);
create table pcp.localizacao_fatores(fator text,peso_pct numeric,nota_terreno_a numeric,nota_terreno_b numeric,nota_terreno_c numeric);
create table pcp.dicionario_campos(tabela text,campo text,tipo text,unidade text,descricao text,dominio_e_observacoes text);
do $$ declare t text; begin for t in select tablename from pg_tables where schemaname='pcp' and tablename<>'dicionario_campos' loop
execute format('alter table pcp.%I add column id bigint generated always as identity primary key, add column origem text not null default ''IMPORTACAO'' check (origem in (''IMPORTACAO'',''TELA'')), add column lancado_por text, add column lancado_em timestamptz not null default now(), add column hash text not null unique', t);
end loop; end $$;
grant usage on schema pcp to anon,authenticated,service_role;grant select,insert,delete on all tables in schema pcp to authenticated;grant all on all tables in schema pcp to service_role;grant usage,select on all sequences in schema pcp to authenticated,service_role;

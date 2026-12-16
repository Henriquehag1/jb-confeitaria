-- Conferência do fechamento antes de salvar (16/12/2026).
-- Motivo: em 15/12 o fechamento contou 12 Nuvem Morango quando havia 10 na geladeira
-- e 6 tinham sido vendidos. O banco somou a diferença como "reposição no fechamento"
-- e o dia ficou com saída zero. Agora o app pergunta antes de salvar quais produtos
-- ficaram acima do que havia na geladeira, sem mostrar número nenhum para quem está fechando.

create or replace function interno.jb_fechamento_suspeitos(p_data date, p_itens jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_ab bigint;
  v_res jsonb;
begin
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then return '[]'::jsonb; end if;
  select id into v_ab from jb_contagem where data = p_data and momento = 'abertura';
  if v_ab is null then return '[]'::jsonb; end if;

  -- Só o que ficou ACIMA do que havia na geladeira (abertura mais reposições do dia).
  -- Sobra maior que o disponível não existe: ou foi reposição sem registro, ou erro de contagem.
  -- (Testado também "nada saiu num produto que sempre vende": avisava em metade dos dias
  -- sem erro nenhum, então ficou de fora para o aviso não virar ruído.)
  with contado as (
    select (e->>'produto_id')::int as produto_id,
           greatest(0, least(999, coalesce((e->>'qtd')::int, 0))) as qtd
    from jsonb_array_elements(p_itens) e
    where (e->>'produto_id') ~ '^[0-9]+$'
  )
  select coalesce(jsonb_agg(jsonb_build_object('produto_id', c.produto_id, 'nome', p.nome) order by p.nome), '[]'::jsonb)
    into v_res
  from contado c
  join jb_produto p on p.id = c.produto_id
  left join jb_contagem_item a on a.contagem_id = v_ab and a.produto_id = c.produto_id
  where c.qtd > coalesce(a.qtd, 0);
  return v_res;
end $$;

revoke all on function interno.jb_fechamento_suspeitos(date, jsonb) from public, anon, authenticated;

-- Equipe e gestor (login normal)
create or replace function public.jb_fechamento_conferir(p_data date, p_itens jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_papel text;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select papel into v_papel from jb_usuario where user_id = auth.uid() and ativo;
  if v_papel is null then raise exception 'sem acesso' using errcode = '42501'; end if;
  if v_papel <> 'gestor' and p_data not in (v_hoje, v_hoje - 1) then
    raise exception 'fora do dia' using errcode = '42501';
  end if;
  return interno.jb_fechamento_suspeitos(p_data, p_itens);
end $$;

revoke all on function public.jb_fechamento_conferir(date, jsonb) from public, anon;
grant execute on function public.jb_fechamento_conferir(date, jsonb) to authenticated;

-- Freela (entra pelo código, sem login)
create or replace function public.jb_freela_fechamento_conferir(p_token text, p_data date, p_itens jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  a public.jb_freela_acesso;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  a := interno.jb_freela_por_token(p_token);
  if a.id is null then raise exception 'sem acesso' using errcode = '42501'; end if;
  if p_data is null or p_data not in (v_hoje, v_hoje - 1) then
    raise exception 'fora do dia' using errcode = '42501';
  end if;
  return interno.jb_fechamento_suspeitos(p_data, p_itens);
end $$;

revoke all on function public.jb_freela_fechamento_conferir(text, date, jsonb) from public;
grant execute on function public.jb_freela_fechamento_conferir(text, date, jsonb) to anon, authenticated;

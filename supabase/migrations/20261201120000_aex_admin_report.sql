-- Incremental: relatório administrativo por organização, calculado a partir das tentativas gravadas.
-- Somente leitura. A autorização (admin da organização) é verificada pela API antes da chamada.
-- Regras equivalentes a aex_learning_read: cada tentativa conclui a atividade; a primeira
-- tentativa de cada exercício define acerto e pontos; repetições entram nas taxas de resposta.

create function public.aex_admin_report(p_organization_id uuid)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  v_organization text;
  v_result jsonb;
begin
  if p_organization_id is null then
    raise sqlstate 'PT400' using message = 'Invalid report parameters';
  end if;
  select name into v_organization from public.organizations where id = p_organization_id;
  if not found then raise sqlstate 'PT404' using message = 'Organization unavailable'; end if;

  with members as (
    select om.user_id as id, p.display_name as name
    from public.organization_members om
    join public.profiles p on p.id = om.user_id
    where om.organization_id = p_organization_id and om.role = 'participant'
  ), member_attempts as (
    select a.id, a.participant_id, a.exercise_id, a.is_correct, a.answered_at
    from public.exercise_attempts a join members m on m.id = a.participant_id
  ), catalog as (
    -- Conteúdo publicado e, para preservar o histórico, exercícios arquivados já respondidos.
    select e.id, e.module_id, e.title, e.category, e.scenario, e.question,
      m.sort_order as module_order, e.sort_order
    from public.exercises e join public.learning_modules m on m.id = e.module_id
    where (e.status = 'published' and m.status = 'published')
      or exists(select 1 from member_attempts a where a.exercise_id = e.id)
  ), known as (
    select a.* from member_attempts a join catalog c on c.id = a.exercise_id
  ), first_attempts as (
    select distinct on (participant_id, exercise_id) participant_id, exercise_id, is_correct
    from known order by participant_id, exercise_id, answered_at, id
  ), totals as (
    select count(*)::integer as total from catalog
  ), participant_rows as (
    select m.id, m.name,
      (select count(*)::integer from known k where k.participant_id = m.id) as responses,
      (select count(*)::integer from known k where k.participant_id = m.id and k.is_correct) as correct,
      (select count(*)::integer from first_attempts f where f.participant_id = m.id) as completed,
      (select count(*)::integer from first_attempts f where f.participant_id = m.id and f.is_correct) as first_correct
    from members m
  ), exercise_rows as (
    select c.*,
      (select count(*)::integer from known k where k.exercise_id = c.id) as responses,
      (select count(*)::integer from known k where k.exercise_id = c.id and k.is_correct) as correct,
      (select count(distinct k.participant_id)::integer from known k where k.exercise_id = c.id) as participants
    from catalog c
  )
  select jsonb_build_object(
    'source', 'server',
    'participants', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id, 'name', r.name, 'group', v_organization,
        'responses', r.responses, 'correct', r.correct, 'incorrect', r.responses - r.correct,
        'accuracy', case when r.responses > 0 then round(r.correct * 100.0 / r.responses, 1) end,
        'summary', jsonb_build_object(
          'total', t.total, 'completed', r.completed, 'correct', r.first_correct,
          'reviewed', r.completed - r.first_correct, 'points', r.completed * 10,
          'isComplete', t.total > 0 and r.completed = t.total,
          'exerciseStats', (select coalesce(jsonb_agg(jsonb_build_object(
              'exerciseId', c.id,
              'attempts', (select count(*) from known k where k.participant_id = r.id and k.exercise_id = c.id),
              'correct', (select count(*) from known k where k.participant_id = r.id and k.exercise_id = c.id and k.is_correct),
              'incorrect', (select count(*) from known k where k.participant_id = r.id and k.exercise_id = c.id and not k.is_correct)
            ) order by c.module_order, c.sort_order, c.id), '[]'::jsonb) from catalog c)),
        'status', case when t.total > 0 and r.completed = t.total then 'completed'
          when r.responses > 0 then 'started' else 'pending' end
      ) order by r.name, r.id), '[]'::jsonb) from participant_rows r cross join totals t),
    'exercises', (select coalesce(jsonb_agg(jsonb_build_object(
        'exercise', jsonb_build_object(
          'id', x.id, 'moduleId', x.module_id, 'title', x.title, 'category', x.category,
          'scenario', x.scenario, 'question', x.question,
          -- Apenas id e texto: gabarito e explicações nunca entram no relatório.
          'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.option_text)
            order by o.sort_order, o.id), '[]'::jsonb) from public.exercise_options o where o.exercise_id = x.id)),
        'metrics', jsonb_build_object('responses', x.responses, 'correct', x.correct,
          'incorrect', x.responses - x.correct,
          'accuracy', case when x.responses > 0 then round(x.correct * 100.0 / x.responses, 1) end),
        'participants', x.participants
      ) order by x.module_order, x.sort_order, x.id), '[]'::jsonb) from exercise_rows x),
    'metrics', (select jsonb_build_object(
        'responses', count(*)::integer,
        'correct', (count(*) filter (where k.is_correct))::integer,
        'incorrect', (count(*) filter (where not k.is_correct))::integer,
        'accuracy', case when count(*) > 0
          then round((count(*) filter (where k.is_correct)) * 100.0 / count(*), 1) end,
        'participants', (select count(*)::integer from members),
        'active', (select count(*)::integer from participant_rows where responses > 0),
        'completed', (select count(*)::integer from participant_rows r cross join totals t
          where t.total > 0 and r.completed = t.total),
        'simulations', (select total from totals)
      ) from known k)
  ) into v_result;
  return v_result;
end;
$$;

-- Função invoker, nunca definer; somente o backend (service_role) pode chamá-la.
revoke all on function public.aex_admin_report(uuid) from public, anon, authenticated;
grant execute on function public.aex_admin_report(uuid) to service_role;

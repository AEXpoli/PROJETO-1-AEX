-- Read-only snapshots for NestJS. No table grants, historical backfill or RLS changes.
-- Free practice has no organization context in the current schema. It is visible
-- only while the participant has exactly one organization membership. Campaign
-- results always retain their original organization, even for shared members.
create function public.aex_admin_read(
  p_admin_id uuid, p_organization_id uuid, p_resource text,
  p_participant_id uuid default null, p_exercise_id uuid default null, p_page integer default 1
) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.organization_members
    where user_id = p_admin_id and organization_id = p_organization_id and role = 'admin') then
    raise sqlstate 'PT403' using message = 'Administrative membership required';
  end if;
  if p_resource is null or p_resource not in ('report','history') or p_page is null or p_page < 1 or p_page > 999999 then
    raise sqlstate 'PT400' using message = 'Invalid report parameters';
  end if;
  if p_participant_id is not null and not exists (select 1 from public.organization_members
    where user_id = p_participant_id and organization_id = p_organization_id and role = 'participant') then
    raise sqlstate 'PT404' using message = 'Participant unavailable';
  end if;
  return (
    with members as materialized (
      select p.id, p.display_name from public.organization_members om
      join public.profiles p on p.id = om.user_id
      where om.organization_id = p_organization_id and om.role = 'participant'
    ), visible as materialized (
      select a.id, a.participant_id, a.exercise_id, a.selected_option_id, a.is_correct, a.answered_at,
        a.result->>'selectedLabel' as selected_label
      from public.exercise_attempts a join members m on m.id = a.participant_id
      where (
        (a.assignment_id is null and not exists (
          select 1 from public.organization_members other
          where other.user_id = a.participant_id and other.organization_id <> p_organization_id
        )) or exists (
          select 1 from public.campaign_assignments ca where ca.id = a.assignment_id
          and ca.participant_id = a.participant_id and ca.organization_id = p_organization_id
        )
      )
    ), catalog as materialized (
      select e.*, e.status = 'published' and lm.status = 'published' as available
      from public.exercises e join public.learning_modules lm on lm.id = e.module_id
      where (e.status = 'published' and lm.status = 'published')
        or exists (select 1 from visible a where a.exercise_id = e.id)
    ), grouped as (
      select participant_id, exercise_id, count(*) as responses,
        count(*) filter (where is_correct) as correct
      from visible group by participant_id, exercise_id
    ), history as (
      select a.id, a.participant_id, m.display_name, a.exercise_id, e.title, e.module_id,
        a.is_correct, coalesce(a.selected_label,o.option_text) as selected_label, a.answered_at
      from visible a join members m on m.id = a.participant_id
      join public.exercises e on e.id = a.exercise_id
      join public.exercise_options o on o.id = a.selected_option_id and o.exercise_id = a.exercise_id
      where (p_participant_id is null or a.participant_id = p_participant_id)
        and (p_exercise_id is null or a.exercise_id = p_exercise_id)
    ), history_page as (
      select * from history order by answered_at desc,id desc limit 50 offset ((p_page-1)*50)
    )
    select case when p_resource = 'history' then jsonb_build_object(
      'source','server','organizationId',p_organization_id,'page',p_page,'pageSize',50,
      'total',(select count(*) from history),
      'entries',coalesce((select jsonb_agg(jsonb_build_object(
        'id',id,'participantId',participant_id,'participantName',display_name,
        'exerciseId',exercise_id,'exerciseTitle',title,'moduleId',module_id,
        'correct',is_correct,'selectedLabel',selected_label,'submittedAt',answered_at
      ) order by answered_at desc,id desc) from history_page),'[]'::jsonb)
    ) else jsonb_build_object(
      'participants',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',display_name,'group',null)
        order by display_name,id) from members),'[]'::jsonb),
      'exercises',coalesce((select jsonb_agg(jsonb_build_object(
        'id',e.id,'moduleId',e.module_id,'title',e.title,'scenario',e.scenario,'question',e.question,
        'sortOrder',e.sort_order,'available',e.available,
        'options',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'label',o.option_text)
          order by o.sort_order,o.id) from public.exercise_options o where o.exercise_id = e.id),'[]'::jsonb)
      ) order by e.module_id,e.sort_order,e.id) from catalog e),'[]'::jsonb),
      'modules',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'title',m.title,
        'description',m.description,'sortOrder',m.sort_order) order by m.sort_order,m.id)
        from public.learning_modules m where m.status = 'published' or exists (
          select 1 from catalog e where e.module_id = m.id
        )),'[]'::jsonb),
      'groups',coalesce((select jsonb_agg(jsonb_build_object('participantId',participant_id,
        'exerciseId',exercise_id,'responses',responses,'correct',correct)
        order by participant_id,exercise_id) from grouped),'[]'::jsonb)
    ) end
  );
end;
$$;
revoke all on function public.aex_admin_read(uuid,uuid,text,uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.aex_admin_read(uuid,uuid,text,uuid,uuid,integer) to service_role;

-- Participant access requests. Backend-only: only the API's service_role calls these
-- functions; identities always come from the token verified by NestJS. Approval creates
-- the profile and a participant membership atomically and never changes an existing role.
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.profiles(id) on delete set null,
  check ((status = 'pending') = (decided_at is null))
);
create unique index access_requests_pending_idx on public.access_requests(organization_id,user_id) where status = 'pending';
create index access_requests_org_status_idx on public.access_requests(organization_id,status,created_at desc);
create index access_requests_user_idx on public.access_requests(user_id,created_at desc);
create index access_requests_decider_idx on public.access_requests(decided_by);
alter table public.access_requests enable row level security;
revoke all on public.access_requests from public, anon, authenticated, service_role;

-- Organizations the confirmed account can still ask to join, plus its latest request per organization.
create function public.aex_access_request_options(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users where id = p_user and email_confirmed_at is not null) then
    raise exception using errcode = '42501', message = 'Confirmed account required';
  end if;
  return jsonb_build_object(
    'organizations', coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'name',o.name) order by o.name,o.id)
      from public.organizations o where not exists (
        select 1 from public.organization_members m where m.organization_id = o.id and m.user_id = p_user
      )),'[]'::jsonb),
    'requests', coalesce((select jsonb_agg(jsonb_build_object(
        'id',r.id,'organizationId',r.organization_id,'organizationName',o.name,'status',r.status,
        'createdAt',r.created_at,'decidedAt',r.decided_at) order by r.created_at desc,r.id)
      from (select distinct on (organization_id) * from public.access_requests
            where user_id = p_user order by organization_id, created_at desc, id) r
      join public.organizations o on o.id = r.organization_id),'[]'::jsonb)
  );
end $$;

create function public.aex_request_access(p_user uuid, p_organization uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_email text; v_meta jsonb; v_name text; v_req public.access_requests;
begin
  select email, raw_user_meta_data into v_email, v_meta from auth.users
    where id = p_user and email_confirmed_at is not null and email is not null;
  if not found then raise exception using errcode = '42501', message = 'Confirmed account required'; end if;
  if not exists (select 1 from public.organizations where id = p_organization) then
    raise exception using errcode = 'PT404', message = 'Organization unavailable';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_organization::text || ':' || p_user::text, 0));
  if exists (select 1 from public.organization_members where organization_id = p_organization and user_id = p_user) then
    raise exception using errcode = '23505', message = 'Already a member';
  end if;
  select * into v_req from public.access_requests
    where organization_id = p_organization and user_id = p_user and status = 'pending';
  if not found then
    if exists (select 1 from public.access_requests where organization_id = p_organization and user_id = p_user
      and status = 'rejected' and decided_at > now() - interval '1 hour') then
      raise exception using errcode = 'PT429', message = 'Wait before requesting again';
    end if;
    -- The name comes from the account itself (signup metadata), never from the request body.
    v_name := left(trim(coalesce(nullif(trim(v_meta->>'display_name'),''), split_part(v_email,'@',1))), 120);
    insert into public.access_requests(organization_id,user_id,display_name,email)
      values (p_organization,p_user,v_name,lower(trim(v_email))) returning * into v_req;
  end if;
  return jsonb_build_object('id',v_req.id,'organizationId',v_req.organization_id,'status',v_req.status,'createdAt',v_req.created_at);
end $$;

create function public.aex_list_access_requests(p_admin uuid, p_organization uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.organization_members
    where organization_id = p_organization and user_id = p_admin and role = 'admin') then
    raise exception using errcode = '42501', message = 'Admin membership required';
  end if;
  return jsonb_build_object(
    'pending', coalesce((select jsonb_agg(jsonb_build_object(
        'id',r.id,'name',r.display_name,'email',r.email,'status',r.status,'createdAt',r.created_at,
        'decidedAt',null,'decidedBy',null) order by r.created_at,r.id)
      from public.access_requests r where r.organization_id = p_organization and r.status = 'pending'),'[]'::jsonb),
    'recent', coalesce((select jsonb_agg(item order by decided_at desc,id) from (
        select r.id, r.decided_at, jsonb_build_object(
          'id',r.id,'name',r.display_name,'email',r.email,'status',r.status,'createdAt',r.created_at,
          'decidedAt',r.decided_at,'decidedBy',p.display_name) as item
        from public.access_requests r left join public.profiles p on p.id = r.decided_by
        where r.organization_id = p_organization and r.status <> 'pending' and r.decided_at > now() - interval '30 days'
        order by r.decided_at desc, r.id limit 50) recent),'[]'::jsonb)
  );
end $$;

create function public.aex_decide_access_request(p_admin uuid, p_organization uuid, p_request uuid, p_approve boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_req public.access_requests;
begin
  if p_approve is null then raise exception using errcode = '22023', message = 'Decision required'; end if;
  perform 1 from public.organization_members
    where organization_id = p_organization and user_id = p_admin and role = 'admin' for share;
  if not found then raise exception using errcode = '42501', message = 'Admin membership required'; end if;
  select * into v_req from public.access_requests where id = p_request and organization_id = p_organization for update;
  if not found then raise exception using errcode = 'PT404', message = 'Request unavailable'; end if;
  if v_req.status <> 'pending' then raise exception using errcode = 'PT409', message = 'Request already decided'; end if;
  if p_approve then
    perform 1 from auth.users where id = v_req.user_id and email_confirmed_at is not null;
    if not found then raise exception using errcode = 'PT404', message = 'Account unavailable'; end if;
    insert into public.profiles(id,display_name) values (v_req.user_id,v_req.display_name) on conflict (id) do nothing;
    -- An existing membership (including admin) is kept as is: approval never promotes or demotes.
    insert into public.organization_members(organization_id,user_id,role)
      values (p_organization,v_req.user_id,'participant') on conflict (organization_id,user_id) do nothing;
  end if;
  update public.access_requests set status = case when p_approve then 'approved' else 'rejected' end,
    decided_at = now(), decided_by = p_admin where id = p_request returning * into v_req;
  return jsonb_build_object('id',v_req.id,'status',v_req.status,'decidedAt',v_req.decided_at);
end $$;

revoke all on function public.aex_access_request_options(uuid) from public, anon, authenticated;
revoke all on function public.aex_request_access(uuid,uuid) from public, anon, authenticated;
revoke all on function public.aex_list_access_requests(uuid,uuid) from public, anon, authenticated;
revoke all on function public.aex_decide_access_request(uuid,uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.aex_access_request_options(uuid) to service_role;
grant execute on function public.aex_request_access(uuid,uuid) to service_role;
grant execute on function public.aex_list_access_requests(uuid,uuid) to service_role;
grant execute on function public.aex_decide_access_request(uuid,uuid,uuid,boolean) to service_role;

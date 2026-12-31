-- (12-31) 방문 기록 + 학번만으로 비밀번호 다시 정하기
create table if not exists mj_visits(
  day date not null, vid text not null, n int not null default 1,
  logged boolean not null default false,
  first timestamptz not null default now(), last timestamptz not null default now(),
  primary key(day,vid));
alter table mj_visits enable row level security;
revoke all on mj_visits from anon, authenticated;
create or replace function mj_visit(p_vid text, p_logged boolean default false)
returns int language plpgsql security definer set search_path = public as $$
begin
  if p_vid is null or length(p_vid) < 4 or length(p_vid) > 40 then return 0; end if;
  insert into mj_visits(day,vid,logged) values ((now() at time zone 'Asia/Seoul')::date, p_vid, coalesce(p_logged,false))
  on conflict (day,vid) do update set n = mj_visits.n + 1, last = now(), logged = mj_visits.logged or coalesce(p_logged,false);
  return 1;
end $$;
create or replace function mj_visit_stats(p_days int default 30)
returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('day',day,'uniq',u,'visits',v,'logged',l) order by day desc),'[]'::jsonb)
  from (select day, count(*)::int u, sum(n)::int v, (count(*) filter (where logged))::int l
        from mj_visits where day > (now() at time zone 'Asia/Seoul')::date - least(greatest(p_days,1),365) group by day) t;
$$;
create or replace function mj_reset(p_sid text, p_pin text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  p_sid := upper(trim(coalesce(p_sid,'')));
  if length(coalesce(p_pin,'')) < 4 then raise exception 'bad_pin'; end if;
  update mj_users set pin_hash = crypt(p_pin, gen_salt('bf')), fails = 0, locked_until = null where sid = p_sid;
  return found;
end $$;
revoke all on function mj_visit(text,boolean), mj_visit_stats(int), mj_reset(text,text) from public;
grant execute on function mj_visit(text,boolean), mj_visit_stats(int), mj_reset(text,text) to anon, authenticated;

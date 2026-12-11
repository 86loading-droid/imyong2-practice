-- 특수 임용 2차 면접 연습: 학생 답안 저장용 (동행 기록과 같은 Supabase 프로젝트, mj_ 접두어로 분리)
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 Run. 여러 번 실행해도 안전합니다.
create extension if not exists pgcrypto with schema extensions;

create table if not exists mj_users(
  sid text primary key,                 -- 학번(공개되지 않음)
  pin_hash text not null,
  uid uuid not null default gen_random_uuid() unique,
  fails int not null default 0,
  locked_until timestamptz,
  created timestamptz not null default now()
);
create table if not exists mj_docs(
  col text not null,                    -- answers | models | insights | feedback
  id text not null,
  data jsonb not null default '{}'::jsonb,
  owner uuid,
  updated timestamptz not null default now(),
  primary key(col,id)
);
alter table mj_users enable row level security;
alter table mj_docs enable row level security;
revoke all on mj_users from anon, authenticated;
revoke all on mj_docs from anon, authenticated;

-- 학번+비밀번호 확인. 처음이면 계정을 만들고, 5회 틀리면 10분 잠금. uid 반환
create or replace function mj_login(p_sid text, p_pin text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare u mj_users;
begin
  p_sid := upper(trim(coalesce(p_sid,'')));
  if length(p_sid) < 4 or length(p_sid) > 20 or p_sid !~ '^[0-9A-Z]+$' then raise exception 'bad_sid'; end if;
  if length(coalesce(p_pin,'')) < 4 then raise exception 'bad_pin'; end if;
  select * into u from mj_users where sid = p_sid;
  if not found then
    insert into mj_users(sid,pin_hash) values (p_sid, crypt(p_pin, gen_salt('bf'))) returning * into u;
    return u.uid;
  end if;
  if u.locked_until is not null and u.locked_until > now() then raise exception 'locked'; end if;
  if crypt(p_pin, u.pin_hash) = u.pin_hash then
    update mj_users set fails = 0, locked_until = null where sid = p_sid;
    return u.uid;
  end if;
  update mj_users set fails = fails + 1,
    locked_until = case when fails + 1 >= 5 then now() + interval '10 minutes' else null end
    where sid = p_sid;
  return null;  -- 틀림(예외로 끝내면 실패 횟수 기록이 취소되므로 null 반환)
end $$;

-- 저장: answers·feedback 은 자기 uid 문서만, models·insights 는 로그인한 누구나
create or replace function mj_put(p_sid text, p_pin text, p_col text, p_id text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me uuid;
begin
  me := mj_login(p_sid, p_pin);
  if me is null then return jsonb_build_object('ok',false,'err','wrong_pin'); end if;
  if p_col not in ('answers','models','insights','feedback') then raise exception 'bad_col'; end if;
  if p_col in ('answers','feedback') and p_id <> me::text then raise exception 'not_owner'; end if;
  if length(p_id) > 80 or octet_length(p_data::text) > 400000 then raise exception 'too_big'; end if;
  insert into mj_docs(col,id,data,owner,updated) values (p_col,p_id,p_data,me,now())
    on conflict (col,id) do update set data = excluded.data, owner = excluded.owner, updated = now();
  return jsonb_build_object('ok',true,'updated',now());
end $$;

-- 읽기: feedback 은 본인 것만, 나머지는 공개(별칭만 담김)
create or replace function mj_list(p_col text)
returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'data',data,'updated',updated)), '[]'::jsonb)
  from mj_docs where col = p_col and p_col in ('answers','models','insights');
$$;
create or replace function mj_get(p_sid text, p_pin text, p_col text, p_id text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me uuid; d jsonb;
begin
  me := mj_login(p_sid, p_pin);
  if me is null then return null; end if;
  if p_col = 'feedback' and p_id <> me::text then raise exception 'not_owner'; end if;
  select data into d from mj_docs where col = p_col and id = p_id;
  return d;
end $$;
create or replace function mj_ping() returns int language sql security definer set search_path = public as $$
  select count(*)::int from mj_docs;
$$;

revoke all on function mj_login(text,text), mj_put(text,text,text,text,jsonb), mj_list(text), mj_get(text,text,text,text), mj_ping() from public;
grant execute on function mj_login(text,text), mj_put(text,text,text,text,jsonb), mj_list(text), mj_get(text,text,text,text), mj_ping() to anon, authenticated;

-- (12-09 추가) 증분 조회: p_since 이후 바뀐 문서만. 동시 접속 때 전송량을 줄임
create index if not exists mj_docs_col_updated on mj_docs(col, updated);
create or replace function mj_since(p_col text, p_since timestamptz)
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object('now', now(), 'rows', coalesce((select jsonb_agg(jsonb_build_object('id',id,'data',data,'updated',updated))
    from mj_docs where col = p_col and p_col in ('answers','models','insights') and (p_since is null or updated > p_since - interval '5 seconds')), '[]'::jsonb));
$$;
revoke all on function mj_since(text,timestamptz) from public;
grant execute on function mj_since(text,timestamptz) to anon, authenticated;
-- (12-10 추가) 학생 비밀번호 원문 보기·초기화(관리자: 구글 로그인 86loading@gmail.com, hschoi@uu.ac.kr), 공개 주소 AI 채점 하루 사용량
alter table mj_users add column if not exists pin_plain text;
alter table mj_users add column if not exists last_login timestamptz;
create table if not exists mj_admin_emails(email text primary key);
insert into mj_admin_emails(email) values ('86loading@gmail.com'),('hschoi@uu.ac.kr') on conflict do nothing;
create table if not exists mj_ai_use(sid text not null, day date not null, n int not null default 0, primary key(sid,day));
alter table mj_admin_emails enable row level security;
alter table mj_ai_use enable row level security;
revoke all on mj_admin_emails, mj_ai_use from anon, authenticated;

-- 로그인: 성공하면 원문 비밀번호·최근 접속 기록. pin_hash 가 빈 값이면(관리자 초기화) 이번 비밀번호로 새로 등록
create or replace function mj_login(p_sid text, p_pin text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare u mj_users;
begin
  p_sid := upper(trim(coalesce(p_sid,'')));
  if length(p_sid) < 4 or length(p_sid) > 20 or p_sid !~ '^[0-9A-Z]+$' then raise exception 'bad_sid'; end if;
  if length(coalesce(p_pin,'')) < 4 then raise exception 'bad_pin'; end if;
  select * into u from mj_users where sid = p_sid;
  if not found then
    insert into mj_users(sid,pin_hash,pin_plain,last_login) values (p_sid, crypt(p_pin, gen_salt('bf')), p_pin, now()) returning * into u;
    return u.uid;
  end if;
  if u.pin_hash = '' then
    update mj_users set pin_hash = crypt(p_pin, gen_salt('bf')), pin_plain = p_pin, fails = 0, locked_until = null, last_login = now() where sid = p_sid;
    return u.uid;
  end if;
  if u.locked_until is not null and u.locked_until > now() then raise exception 'locked'; end if;
  if crypt(p_pin, u.pin_hash) = u.pin_hash then
    update mj_users set fails = 0, locked_until = null, last_login = now(),
      pin_plain = case when pin_plain is distinct from p_pin then p_pin else pin_plain end
      where sid = p_sid;
    return u.uid;
  end if;
  update mj_users set fails = fails + 1,
    locked_until = case when fails + 1 >= 5 then now() + interval '10 minutes' else null end
    where sid = p_sid;
  return null;
end $$;

-- 관리자(구글 로그인 이메일 확인): list / reset
create or replace function mj_admin(p_act text, p_target text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare em text := lower(coalesce(auth.jwt()->>'email','')); users jsonb;
begin
  if em = '' or not exists (select 1 from mj_admin_emails where email = em) then return jsonb_build_object('ok',false,'err','not_admin','email',em); end if;
  if p_act = 'reset' then
    update mj_users set pin_hash = '', pin_plain = null, fails = 0, locked_until = null where sid = upper(trim(coalesce(p_target,'')));
  elsif p_act <> 'list' then raise exception 'bad_act';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'sid',u.sid,'uid',u.uid,'pin_plain',u.pin_plain,'reset',u.pin_hash = '','created',u.created,'last_login',u.last_login,
      'fails',u.fails,'locked_until',u.locked_until,
      'ai_today',coalesce((select n from mj_ai_use a where a.sid=u.sid and a.day=(now() at time zone 'Asia/Seoul')::date),0),
      'answers',coalesce((select (select count(*) from jsonb_object_keys(coalesce(d.data->'items','{}'::jsonb))) from mj_docs d where d.col='answers' and d.id=u.uid::text),0))
    order by u.created), '[]'::jsonb) into users from mj_users u;
  return jsonb_build_object('ok',true,'email',em,'users',users);
end $$;
revoke all on function mj_admin(text,text) from public, anon;
grant execute on function mj_admin(text,text) to authenticated;

-- AI 채점 하루 사용량: 학번 확인 뒤 1 늘림. 상한을 넘으면 limit
create or replace function mj_ai_take(p_sid text, p_pin text, p_limit int)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me uuid; d date := (now() at time zone 'Asia/Seoul')::date; c int;
begin
  me := mj_login(p_sid, p_pin);
  if me is null then return jsonb_build_object('ok',false,'err','wrong_pin'); end if;
  insert into mj_ai_use(sid,day,n) values (upper(trim(p_sid)),d,0) on conflict do nothing;
  select n into c from mj_ai_use where sid=upper(trim(p_sid)) and day=d for update;
  if c >= greatest(coalesce(p_limit,10),1) then return jsonb_build_object('ok',false,'err','limit','n',c); end if;
  update mj_ai_use set n = n + 1 where sid=upper(trim(p_sid)) and day=d;
  return jsonb_build_object('ok',true,'n',c+1);
end $$;
revoke all on function mj_ai_take(text,text,int) from public;
grant execute on function mj_ai_take(text,text,int) to anon, authenticated;

-- (12-11 추가) AI 호출이 끝내 실패하면 오늘 횟수 되돌림
create or replace function mj_ai_refund(p_sid text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me uuid; d date := (now() at time zone 'Asia/Seoul')::date;
begin
  me := mj_login(p_sid, p_pin);
  if me is null then return jsonb_build_object('ok',false); end if;
  update mj_ai_use set n = greatest(n - 1, 0) where sid = upper(trim(p_sid)) and day = d;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function mj_ai_refund(text,text) from public;
grant execute on function mj_ai_refund(text,text) to anon, authenticated;

-- (12-11 추가) 컴퓨터 없이 도는 매일 점검용: 학생 개인정보 없는 집계만 돌려줌, AI 점검 호출은 하루 5회까지
create or replace function mj_health()
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'now', now(),
    'students', (select count(*) from mj_users where sid not like 'ZZ%'),
    'active_1d', (select count(*) from mj_users where sid not like 'ZZ%' and last_login > now() - interval '1 day'),
    'locked', (select count(*) from mj_users where locked_until > now()),
    'reset_pending', (select count(*) from mj_users where pin_hash = ''),
    'answer_docs', (select count(*) from mj_docs where col = 'answers'),
    'answers', (select coalesce(sum((select count(*) from jsonb_object_keys(coalesce(data->'items','{}'::jsonb)))),0) from mj_docs where col = 'answers'),
    'ai_today', (select coalesce(sum(n),0) from mj_ai_use where sid not like '\_%' and day = (now() at time zone 'Asia/Seoul')::date),
    'ai_maxed', (select count(*) from mj_ai_use where sid not like '\_%' and day = (now() at time zone 'Asia/Seoul')::date and n >= 10));
$$;
grant execute on function mj_health() to anon, authenticated;

create or replace function mj_health_take()
returns boolean language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; c int;
begin
  insert into mj_ai_use(sid,day,n) values ('_HEALTH',d,0) on conflict do nothing;
  select n into c from mj_ai_use where sid='_HEALTH' and day=d for update;
  if c >= 5 then return false; end if;
  update mj_ai_use set n = n + 1 where sid='_HEALTH' and day=d;
  return true;
end $$;
revoke all on function mj_health_take() from public;
grant execute on function mj_health_take() to anon, authenticated;

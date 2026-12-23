-- Passed On: an object ("thing") carries a tag with a code. Everyone who holds it adds a "stop".
-- Nobody signs in. The code on the tag is the only way to read a story, so the tables get no grants
-- at all: a visitor can never list things or guess what else exists. Every read and write goes
-- through the functions at the bottom, which take the code (and, for the keeper, a secret key).

create schema private;

create table public.things (
  id         bigint generated always as identity primary key,
  code       text not null unique check (code ~ '^[a-z0-9]{8,10}$'),
  key_hash   bytea,                                    -- null: nobody can manage it (the example)
  name       text not null check (char_length(name) between 2 and 60),
  kind       text not null check (kind in ('umbrella','book','bear','coat','cup','guitar','bag','box')),
  colour     smallint not null check (colour between 0 and 7),
  wish       text not null default '' check (char_length(wish) <= 160),
  example    boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.stops (
  id         bigint generated always as identity primary key,
  thing_id   bigint not null references public.things (id) on delete cascade,
  n          smallint not null,
  key_hash   bytea,                                    -- lets the author take their own words back
  who        text not null check (char_length(who) between 1 and 40),
  place      text not null default '' check (char_length(place) <= 60),
  note       text not null default '' check (char_length(note) <= 280),
  year       smallint not null check (year between 1850 and 2100),
  patch      jsonb not null,
  reports    smallint not null default 0,
  hidden     boolean not null default false,
  created_at timestamptz not null default now(),
  unique (thing_id, n)
);
create index things_created_idx on public.things (created_at);
create index stops_created_idx on public.stops (created_at);

alter table public.things enable row level security;
alter table public.stops enable row level security;

-- ---------- helpers, out of reach of the Data API ----------
create function private.hash(p_key text) returns bytea language sql immutable set search_path = ''
  as $$ select sha256(convert_to(p_key, 'UTF8')) $$;

create function private.new_key() returns text language sql volatile set search_path = ''
  as $$ select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') $$;

-- eight letters and digits that nobody mixes up on a paper tag (no 0/o, 1/i/l, u/v)
create function private.new_code() returns text language plpgsql volatile set search_path = '' as $$
declare abc constant text := '23456789abcdefghjkmnpqrstwxyz'; c text; b bytea;
begin
  loop
    b := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex'); c := '';
    for i in 0..7 loop  -- the first six bytes of a v4 uuid are fully random
      c := c || substr(abc, 1 + (get_byte(b, case when i < 6 then i else 10 + i end) * 256
                                + get_byte(b, 26 + (i % 6))) % length(abc), 1);
    end loop;
    exit when not exists (select 1 from public.things where code = c);
  end loop;
  return c;
end $$;

-- a story is public to whoever finds the tag: keep links and ways to contact people out of it
create function private.clean(p_text text) returns text language plpgsql immutable set search_path = '' as $$
declare t text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
begin
  if t ~* '(https?:|www\.|[a-z0-9]\.(com|net|org|io|pl|de|uk|ru|xyz|shop|info|app)\M)' then raise exception 'NO_LINKS'; end if;
  if t ~ '\S+@\S+' or t ~ '(\d[\s().+-]*){7,}' then raise exception 'NO_CONTACTS'; end if;
  return t;
end $$;

-- a patch is a few small numbers: {"f":fabric,"p":pattern,"s":stamp,"d":[[colour,width,x,y,x,y,...],...]}
create function private.patch_ok(p jsonb) returns boolean language plpgsql immutable set search_path = '' as $$
declare line jsonb; v jsonb;
begin
  if jsonb_typeof(p) is distinct from 'object' or length(p::text) > 14000 then return false; end if;
  if exists (select 1 from jsonb_object_keys(p) k where k not in ('f','p','s','d')) then return false; end if;
  if jsonb_typeof(p->'f') is distinct from 'number' or jsonb_typeof(p->'p') is distinct from 'number'
     or jsonb_typeof(p->'s') is distinct from 'number' or jsonb_typeof(p->'d') is distinct from 'array' then return false; end if;
  if (p->>'f')::numeric not between 0 and 7 or (p->>'p')::numeric not between 0 and 5 or (p->>'s')::numeric not between 0 and 12 then return false; end if;
  if jsonb_array_length(p->'d') > 60 then return false; end if;
  for line in select * from jsonb_array_elements(p->'d') loop
    if jsonb_typeof(line) <> 'array' or jsonb_array_length(line) < 4 then return false; end if;
    for v in select * from jsonb_array_elements(line) loop
      if jsonb_typeof(v) <> 'number' or (v#>>'{}')::numeric not between 0 and 100 then return false; end if;
    end loop;
  end loop;
  return true;
end $$;
alter table public.stops add constraint stops_patch_ok check (private.patch_ok(patch));

create function private.story(t public.things, p_all boolean) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', t.code, 'name', t.name, 'kind', t.kind, 'colour', t.colour, 'wish', t.wish,
    'example', t.example, 'since', t.created_at, 'stops', coalesce((
      select jsonb_agg(jsonb_build_object('n', s.n, 'who', s.who, 'place', s.place, 'note', s.note, 'year', s.year,
               'patch', s.patch, 'at', s.created_at)
             || case when p_all then jsonb_build_object('hidden', s.hidden, 'reports', s.reports) else '{}' end order by s.n)
      from public.stops s where s.thing_id = t.id and (p_all or not s.hidden)), '[]'))
$$;

create function private.keeper(p_code text, p_key text) returns public.things language plpgsql stable set search_path = '' as $$
declare t public.things;
begin
  select * into t from public.things where code = lower(btrim(p_code)) and key_hash = private.hash(p_key);
  if not found then raise exception 'NOT_KEEPER'; end if;
  return t;
end $$;

-- ---------- what a visitor may do ----------
create function public.create_thing(p_name text, p_kind text, p_colour int, p_wish text default '')
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare k text := private.new_key(); c text; nm text := private.clean(p_name); w text := private.clean(p_wish);
begin
  if char_length(nm) not between 2 and 60 or char_length(w) > 160 then raise exception 'BAD_LENGTH'; end if;
  perform pg_advisory_xact_lock(7101);
  if (select count(*) from public.things where created_at > now() - interval '1 hour') >= 300 then raise exception 'BUSY'; end if;
  c := private.new_code();
  insert into public.things (code, key_hash, name, kind, colour, wish) values (c, private.hash(k), nm, p_kind, p_colour, w);
  return jsonb_build_object('code', c, 'key', k);
end $$;

create function public.read_thing(p_code text) returns jsonb language sql stable security definer set search_path = ''
  as $$ select private.story(t, false) from public.things t where t.code = lower(btrim(p_code)) $$;

create function public.add_stop(p_code text, p_who text, p_place text, p_note text, p_year int, p_patch jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare t public.things; k text := private.new_key(); nn int; last timestamptz;
  w text := private.clean(p_who); pl text := private.clean(p_place); nt text := private.clean(p_note);
begin
  select * into t from public.things where code = lower(btrim(p_code)) for update;   -- one stop at a time
  if not found then raise exception 'NO_THING'; end if;
  if t.example then raise exception 'EXAMPLE'; end if;
  if char_length(w) not between 1 and 40 or char_length(pl) > 60 or char_length(nt) > 280 then raise exception 'BAD_LENGTH'; end if;
  if p_year is null or p_year not between 1850 and extract(year from now())::int + 1 then raise exception 'BAD_YEAR'; end if;
  if not private.patch_ok(p_patch) then raise exception 'BAD_PATCH'; end if;
  select coalesce(max(n), 0) + 1, max(created_at) into nn, last from public.stops where thing_id = t.id;
  if nn > 400 then raise exception 'FULL'; end if;
  if last > now() - interval '15 seconds' then raise exception 'TOO_SOON'; end if;
  insert into public.stops (thing_id, n, key_hash, who, place, note, year, patch)
    values (t.id, nn, private.hash(k), w, pl, nt, p_year, p_patch);
  return jsonb_build_object('n', nn, 'key', k);
end $$;

-- three reports hide a stop until the keeper has looked at it
create function public.report_stop(p_code text, p_n int) returns void language sql volatile security definer set search_path = '' as $$
  update public.stops s set reports = least(s.reports + 1, 1000), hidden = s.hidden or s.reports = 2
  from public.things t where t.id = s.thing_id and t.code = lower(btrim(p_code)) and s.n = p_n and not t.example
$$;

-- the author takes their stop back, words and drawing included
create function public.take_back_stop(p_code text, p_n int, p_key text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from public.stops s using public.things t
    where t.id = s.thing_id and t.code = lower(btrim(p_code)) and s.n = p_n and s.key_hash = private.hash(p_key);
  return found;
end $$;

-- ---------- what the keeper of the tag may do ----------
create function public.keeper_read(p_code text, p_key text) returns jsonb language sql stable security definer set search_path = ''
  as $$ select private.story(private.keeper(p_code, p_key), true) $$;

create function public.keeper_hide(p_code text, p_key text, p_n int, p_hidden boolean) returns void language plpgsql volatile security definer set search_path = '' as $$
declare t public.things := private.keeper(p_code, p_key);
begin
  update public.stops set hidden = p_hidden, reports = case when p_hidden then reports else 0 end where thing_id = t.id and n = p_n;
end $$;

create function public.keeper_delete(p_code text, p_key text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare t public.things := private.keeper(p_code, p_key);
begin
  delete from public.things where id = t.id;
end $$;

revoke execute on all functions in schema private from public;
revoke execute on all functions in schema public from public;
grant execute on function public.create_thing(text, text, int, text), public.read_thing(text),
  public.add_stop(text, text, text, text, int, jsonb), public.report_stop(text, int), public.take_back_stop(text, int, text),
  public.keeper_read(text, text), public.keeper_hide(text, text, int, boolean), public.keeper_delete(text, text) to anon, authenticated;

-- ---------- one invented story, so the front page has something to show ----------
with t as (
  insert into public.things (code, name, kind, colour, wish, example)
  values ('oldguitar', 'The loud blue guitar', 'guitar', 0, 'Learn one song on it, then find someone who knows none.', true) returning id
)
insert into public.stops (thing_id, n, who, place, note, year, patch) select t.id, v.* from t, (values
  (1::smallint, 'Marta', 'Gdynia', 'Bought it with my first pay from the shipyard canteen. My landlady asked me to stop by the second evening.', 1974::smallint, '{"f":7,"p":1,"s":3,"d":[]}'::jsonb),
  (2::smallint, 'Marta''s brother Olek', 'Gdynia', 'I was only borrowing it. For eleven years.', 1981::smallint, '{"f":2,"p":0,"s":0,"d":[[1,5,22,34,34,28,46,34],[1,5,56,34,68,28,80,34],[1,6,26,58,38,72,52,76,66,72,78,58]]}'::jsonb),
  (3::smallint, 'Ines', 'Porto', 'Olek paid his half of the petrol with it. It has a dent from the Pyrenees.', 1992::smallint, '{"f":5,"p":0,"s":0,"d":[[4,7,6,78,28,38,42,60,60,24,94,78],[7,5,52,38,60,24,68,36]]}'::jsonb),
  (4::smallint, 'Room 12, music school', 'Porto', 'Forty children, nine strings broken, one real guitarist.', 2006::smallint, '{"f":1,"p":2,"s":10,"d":[]}'::jsonb),
  (5::smallint, 'Tomé', 'Ghent', 'I was the one. Took it to my first concert and it was louder than me.', 2017::smallint, '{"f":3,"p":3,"s":2,"d":[]}'::jsonb),
  (6::smallint, 'Noor', 'Ghent', 'Tomé left it on my doorstep with a note: your turn. I know two chords now.', 2026::smallint, '{"f":6,"p":0,"s":0,"d":[[4,6,50,80,50,40],[3,6,50,60,34,50],[3,6,50,54,68,44],[1,9,50,34,42,26,50,18,58,26,50,34]]}'::jsonb)
) as v(n, who, place, note, year, patch);

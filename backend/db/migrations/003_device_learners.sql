create table if not exists learners (
  id uuid primary key,
  created_at timestamptz not null default now()
);

-- Replaces any earlier user-keyed tables (they only held test data).
drop table if exists certificates, user_badges, xp_events, streaks, lesson_starts, progress, profiles cascade;

create table profiles (
  user_id uuid primary key references learners(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_-]{3,24}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  bio text not null default '',
  is_public boolean not null default true,
  tz text not null default 'UTC',
  total_xp int not null default 0,
  created_at timestamptz not null default now()
);
create index profiles_xp_idx on profiles (total_xp desc) where is_public;

create table progress (
  user_id uuid not null references learners(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index progress_user_time_idx on progress (user_id, completed_at desc);

create table lesson_starts (
  user_id uuid not null references learners(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  started_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table streaks (
  user_id uuid primary key references learners(id) on delete cascade,
  current_days int not null default 0,
  longest_days int not null default 0,
  freezes int not null default 0,
  last_active date not null
);

create table xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references learners(id) on delete cascade,
  kind text not null,
  ref uuid not null,
  xp int not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index xp_events_time_idx on xp_events (created_at, user_id);
create index xp_events_user_time_idx on xp_events (user_id, created_at);

create table user_badges (
  user_id uuid not null references learners(id) on delete cascade,
  code text not null references badges(code) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, code)
);

create table certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references learners(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);
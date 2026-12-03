-- Requires Neon Auth to be enabled (it creates the neon_auth schema).
-- Learner data moves from our own users table to Neon Auth users.
drop table if exists certificates, streaks, progress cascade;
drop table if exists users cascade;

alter table courses add column if not exists duration_sec int not null default 0;
alter table courses add column if not exists sort_order int not null default 0;
alter table courses add column if not exists seeded_at timestamptz;

create table if not exists shelves (
  slug text primary key,
  title text not null,
  emoji text not null default '📚',
  blurb text,
  warning text,
  sort_order int not null default 0
);

create table if not exists profiles (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_-]{3,24}$'),
  bio text not null default '',
  is_public boolean not null default true,
  tz text not null default 'UTC',
  total_xp int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists profiles_xp_idx on profiles (total_xp desc) where is_public;

create table if not exists progress (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index if not exists progress_user_time_idx on progress (user_id, completed_at desc);

create table if not exists lesson_starts (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  started_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists streaks (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  current_days int not null default 0,
  longest_days int not null default 0,
  freezes int not null default 0,
  last_active date not null
);

create table if not exists xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  kind text not null,
  ref uuid not null,
  xp int not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index if not exists xp_events_time_idx on xp_events (created_at, user_id);
create index if not exists xp_events_user_time_idx on xp_events (user_id, created_at);

create table if not exists badges (
  code text primary key,
  name text not null,
  description text not null,
  icon text not null,
  sort_order int not null default 0
);
create table if not exists user_badges (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  code text not null references badges(code) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, code)
);

create table if not exists certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

insert into badges (code, name, description, icon, sort_order) values
 ('first-lesson','First Step','Complete your first lesson','🌱',1),
 ('lessons-10','Warming Up','Complete 10 lessons','⚡',2),
 ('lessons-50','On a Roll','Complete 50 lessons','🚀',3),
 ('lessons-100','Centurion','Complete 100 lessons','💯',4),
 ('streak-3','Spark','Reach a 3-day streak','✨',5),
 ('streak-7','Week Warrior','Reach a 7-day streak','🔥',6),
 ('streak-30','Habit Built','Reach a 30-day streak','🏅',7),
 ('streak-100','Unstoppable','Reach a 100-day streak','👑',8),
 ('first-certificate','Certified','Earn your first certificate','🎓',9),
 ('courses-3','Triple Threat','Finish 3 courses','🥉',10),
 ('courses-10','Course Crusher','Finish 10 courses','🏆',11),
 ('night-owl','Night Owl','Finish a lesson between midnight and 5am','🦉',12),
 ('early-bird','Early Bird','Finish a lesson between 5am and 8am','🐦',13),
 ('xp-1000','Thousand Club','Earn 1,000 XP','💎',14)
on conflict (code) do nothing;
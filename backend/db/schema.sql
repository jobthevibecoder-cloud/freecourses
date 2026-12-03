create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  tag text not null,
  level text not null default 'beginner',
  thumbnail text,
  channel_title text,
  youtube_playlist_id text unique not null,
  lesson_count int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists courses_tag_idx on courses(tag);
create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  position int not null,
  youtube_video_id text not null,
  title text not null,
  duration_sec int not null default 0,
  unique (course_id, youtube_video_id)
);
create index if not exists lessons_course_pos_idx on lessons(course_id, position);
create table if not exists progress (
  user_id uuid not null references users(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create table if not exists streaks (
  user_id uuid primary key references users(id) on delete cascade,
  current_days int not null,
  longest_days int not null,
  last_active date not null
);
create table if not exists certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);
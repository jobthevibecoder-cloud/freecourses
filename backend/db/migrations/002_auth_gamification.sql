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

create table if not exists badges (
  code text primary key,
  name text not null,
  description text not null,
  icon text not null,
  sort_order int not null default 0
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
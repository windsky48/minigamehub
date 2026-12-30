create table if not exists ward_rooms (
  code text primary key,
  host text not null,
  created_at timestamptz not null default now(),
  state jsonb,
  messages jsonb not null default '[]'
);
create index if not exists ward_rooms_host_created on ward_rooms(host, created_at);
create table if not exists ward_members (
  code text not null references ward_rooms(code) on delete cascade,
  account text not null,
  name text not null,
  progress jsonb,
  seen_at timestamptz not null default now(),
  primary key (code, account)
);
alter table ward_rooms enable row level security;
alter table ward_members enable row level security;

-- Upgrades existing double-player rooms without rewriting their saved progress.
alter table ward_rooms add column if not exists voice jsonb not null default '{}';
alter table ward_members add column if not exists ready boolean not null default false;
alter table ward_members add column if not exists active boolean not null default true;
alter table ward_members add column if not exists mainland boolean not null default false;
alter table ward_members add column if not exists avatar integer not null default 0 check (avatar between 0 and 4);

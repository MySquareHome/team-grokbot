create table if not exists app_users (
  id text primary key,
  username text not null unique,
  name text not null,
  role text not null check (role in ('sales', 'design', 'admin', 'pm', 'dave')),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists app_users_username_idx on app_users (username);

alter table app_users drop constraint if exists app_users_role_check;

alter table app_users
  add constraint app_users_role_check
  check (role in ('sales', 'design', 'admin', 'pm', 'dave', 'pending'));

alter table app_users
  add column if not exists status text not null default 'active';

alter table app_users
  add column if not exists display_name text;

alter table app_users drop constraint if exists app_users_status_check;

alter table app_users
  add constraint app_users_status_check
  check (status in ('pending', 'active'));

update app_users
set display_name = split_part(name, ' ', 1)
where display_name is null or display_name = '';

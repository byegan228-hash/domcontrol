-- ═════════════════════════════════════════════════════════════════════
--  ЧАСТЬ 2 · Функции, RLS и демо-комплексы
-- ═════════════════════════════════════════════════════════════════════

-- ═════════════════════════════════════════════════════════════════════
--  ФУНКЦИИ ПОМОЩНИКИ
-- ═════════════════════════════════════════════════════════════════════
create or replace function public.current_role()
returns text
language sql stable security definer set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'resident');
$$;

create or replace function public.current_complex()
returns text
language sql stable security definer set search_path = public
as $$
  select complex_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.current_role() in
    ('superadmin','director','manager','dispatcher','accountant','technician');
$$;

-- Автоматическое создание профиля после регистрации
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, phone, role, apartment, complex_id)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'role', 'resident'),
    coalesce(new.raw_user_meta_data->>'apartment', ''),
    coalesce(new.raw_user_meta_data->>'complex_id', 'comfort')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Обновление updated_at у заявок
create or replace function public.touch_request()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists requests_touch on public.requests;
create trigger requests_touch
  before update on public.requests
  for each row execute function public.touch_request();

-- ═════════════════════════════════════════════════════════════════════
--  RLS: доступ по ролям
-- ═════════════════════════════════════════════════════════════════════
alter table public.profiles enable row level security;
alter table public.complexes enable row level security;
alter table public.requests enable row level security;
alter table public.request_comments enable row level security;
alter table public.request_history enable row level security;
alter table public.meter_readings enable row level security;
alter table public.bills enable row level security;
alter table public.announcements enable row level security;
alter table public.notifications enable row level security;
alter table public.messages enable row level security;
alter table public.feedback enable row level security;

-- Профили
create policy "profiles: читать свой" on public.profiles
  for select using (id = auth.uid() or public.is_staff());
create policy "profiles: обновлять свой" on public.profiles
  for update using (id = auth.uid() or public.current_role() = 'superadmin');
create policy "profiles: создаёт триггер" on public.profiles
  for insert with check (id = auth.uid());

-- Комплексы
create policy "complexes: читать всем" on public.complexes
  for select using (auth.uid() is not null);
create policy "complexes: менять руководству" on public.complexes
  for all using (public.current_role() in ('superadmin','director'))
  with check (public.current_role() in ('superadmin','director'));

-- Заявки: житель — только свои, сотрудник — по своему ЖК, админ — всё
create policy "requests: читать" on public.requests
  for select using (
    resident_id = auth.uid()
    or public.current_role() = 'superadmin'
    or (public.is_staff() and complex_id = public.current_complex())
    or (public.current_role() = 'technician' and assignee_id = auth.uid())
  );
create policy "requests: создавать" on public.requests
  for insert with check (
    resident_id = auth.uid() or public.is_staff()
  );
create policy "requests: менять" on public.requests
  for update using (
    public.current_role() = 'superadmin'
    or (public.is_staff() and complex_id = public.current_complex())
    or (public.current_role() = 'technician' and assignee_id = auth.uid())
  );
create policy "requests: житель оценивает свою" on public.requests
  for update using (resident_id = auth.uid());

-- Комментарии и история — по доступу к заявке
create policy "comments: читать" on public.request_comments
  for select using (exists (select 1 from public.requests r where r.id = request_id));
create policy "comments: писать" on public.request_comments
  for insert with check (author_id = auth.uid());
create policy "history: читать" on public.request_history
  for select using (exists (select 1 from public.requests r where r.id = request_id));
create policy "history: писать" on public.request_history
  for insert with check (public.is_staff());

-- Показания
create policy "meters: читать свои" on public.meter_readings
  for select using (user_id = auth.uid() or public.is_staff());
create policy "meters: вносить свои" on public.meter_readings
  for insert with check (user_id = auth.uid());
create policy "meters: править свои" on public.meter_readings
  for update using (user_id = auth.uid());

-- Платежи
create policy "bills: читать свои" on public.bills
  for select using (user_id = auth.uid() or public.is_staff());
create policy "bills: бухгалтерия меняет" on public.bills
  for all using (public.current_role() in ('superadmin','accountant','director'))
  with check (public.current_role() in ('superadmin','accountant','director'));

-- Объявления
create policy "announcements: читать" on public.announcements
  for select using (published or public.is_staff());
create policy "announcements: менять" on public.announcements
  for all using (public.is_staff()) with check (public.is_staff());

-- Уведомления
create policy "notifications: свои" on public.notifications
  for select using (user_id = auth.uid());
create policy "notifications: читать-все" on public.notifications
  for update using (user_id = auth.uid());
create policy "notifications: создавать" on public.notifications
  for insert with check (public.is_staff());

-- Сообщения
create policy "messages: читать" on public.messages
  for select using (resident_id = auth.uid() or public.is_staff());
create policy "messages: писать" on public.messages
  for insert with check (author_id = auth.uid());

-- Обратная связь
create policy "feedback: писать" on public.feedback
  for insert with check (author_id = auth.uid());
create policy "feedback: читать" on public.feedback
  for select using (public.is_staff());

-- ═════════════════════════════════════════════════════════════════════
--  ДЕМО-КОМПЛЕКСЫ
-- ═════════════════════════════════════════════════════════════════════
insert into public.complexes (id, name, address, district, buildings, apartments, residents, manager)
values
  ('comfort', 'Триумф Астаны', 'пр. Кабанбай батыра, 11', 'район Нура', 7, 1180, 2640, 'Саян Абдрахманов'),
  ('north', 'Бигвилль Поколение', 'пр. Кабанбай батыра, 38', 'район Есиль', 16, 2860, 5480, 'Карина Темирова'),
  ('altyn', 'Nexpo Classic Style', 'ул. Турара Рыскулова, 1/1', 'район Есиль', 5, 940, 1890, 'Азамат Мухамедов'),
  ('city', 'Qasteev', 'ул. Бухар жырау, 20В', 'район Есиль', 6, 720, 1420, 'Мадина Сарсенова')
on conflict (id) do nothing;

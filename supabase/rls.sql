-- DomControl · RLS и политики доступа
-- Выполните этот файл целиком в SQL Editor (New query → вставить → Run).

do $$
declare
  t text;
begin
  foreach t in array array['profiles','complexes','requests','request_comments','request_history','meter_readings','bills','announcements','notifications','messages','feedback']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "profiles_select" on public.profiles for select
  using (id = auth.uid() or public.is_staff());
create policy "profiles_update" on public.profiles for update
  using (id = auth.uid() or public.current_role() = 'superadmin');
create policy "profiles_insert" on public.profiles for insert
  with check (id = auth.uid());

create policy "complexes_select" on public.complexes for select
  using (auth.uid() is not null);
create policy "complexes_write" on public.complexes for all
  using (public.current_role() in ('superadmin','director'))
  with check (public.current_role() in ('superadmin','director'));

create policy "requests_select" on public.requests for select
  using (
    resident_id = auth.uid()
    or public.current_role() = 'superadmin'
    or (public.is_staff() and complex_id = public.current_complex())
    or (public.current_role() = 'technician' and assignee_id = auth.uid())
  );
create policy "requests_insert" on public.requests for insert
  with check (resident_id = auth.uid() or public.is_staff());
create policy "requests_update" on public.requests for update
  using (
    resident_id = auth.uid()
    or public.current_role() = 'superadmin'
    or (public.is_staff() and complex_id = public.current_complex())
    or (public.current_role() = 'technician' and assignee_id = auth.uid())
  );

create policy "comments_select" on public.request_comments for select
  using (exists (select 1 from public.requests r where r.id = request_id));
create policy "comments_insert" on public.request_comments for insert
  with check (author_id = auth.uid());

create policy "history_select" on public.request_history for select
  using (exists (select 1 from public.requests r where r.id = request_id));
create policy "history_insert" on public.request_history for insert
  with check (public.is_staff());

create policy "meters_select" on public.meter_readings for select
  using (user_id = auth.uid() or public.is_staff());
create policy "meters_insert" on public.meter_readings for insert
  with check (user_id = auth.uid());
create policy "meters_update" on public.meter_readings for update
  using (user_id = auth.uid());

create policy "bills_select" on public.bills for select
  using (user_id = auth.uid() or public.is_staff());
create policy "bills_write" on public.bills for all
  using (public.current_role() in ('superadmin','accountant','director'))
  with check (public.current_role() in ('superadmin','accountant','director'));

create policy "announcements_select" on public.announcements for select
  using (published or public.is_staff());
create policy "announcements_write" on public.announcements for all
  using (public.is_staff()) with check (public.is_staff());

create policy "notifications_select" on public.notifications for select
  using (user_id = auth.uid());
create policy "notifications_update" on public.notifications for update
  using (user_id = auth.uid());
create policy "notifications_insert" on public.notifications for insert
  with check (public.is_staff());

create policy "messages_select" on public.messages for select
  using (resident_id = auth.uid() or public.is_staff());
create policy "messages_insert" on public.messages for insert
  with check (author_id = auth.uid());

create policy "feedback_insert" on public.feedback for insert
  with check (author_id = auth.uid());
create policy "feedback_select" on public.feedback for select
  using (public.is_staff());

insert into public.complexes (id, name, address, district, buildings, apartments, residents, manager)
values
  ('comfort', 'Триумф Астаны', 'пр. Кабанбай батыра, 11', 'район Нура', 7, 1180, 2640, 'Саян Абдрахманов'),
  ('north', 'Бигвилль Поколение', 'пр. Кабанбай батыра, 38', 'район Есиль', 16, 2860, 5480, 'Карина Темирова'),
  ('altyn', 'Nexpo Classic Style', 'ул. Турара Рыскулова, 1/1', 'район Есиль', 5, 940, 1890, 'Азамат Мухамедов'),
  ('city', 'Qasteev', 'ул. Бухар жырау, 20В', 'район Есиль', 6, 720, 1420, 'Мадина Сарсенова')
on conflict (id) do nothing;

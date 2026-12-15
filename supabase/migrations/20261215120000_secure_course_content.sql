-- Контрольована видача вмісту курсів.
--
-- Проблема: `site_content` мав політику «Anyone can read site content» (using (true))
-- і grant select для anon — тобто будь-хто без входу міг прочитати весь зміст
-- трьох курсів одним запитом.
--
-- Порядок доступу (підтверджено власником):
--   • без входу — лише назва, опис і публічні посилання курсу;
--   • слухач — повний вміст лише тих курсів, на які він підписаний
--     (course_subscriptions за user_id або email);
--   • викладач — повний вміст усіх курсів.
--
-- Ця міграція ЛИШЕ ДОДАЄ функції (безпечно для старого фронтенду).
-- Закриття таблиці — окремий крок у кінці файлу, виконується ВРУЧНУ
-- після публікації фронтенду, який читає через read_course_content().

create or replace function public.course_card(_course jsonb)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', _course->>'id',
    'title', coalesce(_course->>'title', ''),
    'subtitle', coalesce(_course->>'subtitle', ''),
    'description', coalesce(_course->>'description', ''),
    'viberUrl', _course->'viberUrl',
    'knowledgeBaseUrl', _course->'knowledgeBaseUrl',
    'active', _course->'active',
    'modules', '[]'::jsonb
  )
$$;

create or replace function public.read_course_content()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with src as (
    select coalesce(data, '[]'::jsonb) as data
    from public.site_content
    where id = 'main'
  ), me as (
    select auth.uid() as uid,
           lower(coalesce(auth.jwt() ->> 'email', '')) as email
  ), mine as (
    -- Курс слухача визначає активна реєстрація (так само, як у застосунку:
    -- status = 'active' у student_registrations; решта курсів лишаються закритими).
    select distinct sr.course_id
    from public.student_registrations sr, me
    where sr.status = 'active'
      and me.email <> ''
      and lower(sr.email) = me.email
  )
  select case
    when exists (
      select 1 from public.user_roles r, me
      where r.user_id = me.uid and r.role = 'teacher'
    ) then (select data from src)
    else coalesce((
      select jsonb_agg(
        case when c->>'id' in (select course_id from mine) then c
             else public.course_card(c) end
        order by ord
      )
      from src, jsonb_array_elements(src.data) with ordinality as t(c, ord)
    ), '[]'::jsonb)
  end
$$;

grant execute on function public.read_course_content() to anon, authenticated;
grant execute on function public.course_card(jsonb) to anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- КРОК 2 (вручну, ПІСЛЯ публікації фронтенду з read_course_content):
--
-- drop policy if exists "Anyone can read site content" on public.site_content;
-- revoke select on public.site_content from anon;
-- create policy "Teachers can read site content" on public.site_content
--   for select to authenticated using (public.has_role(auth.uid(), 'teacher'));
--
-- Після цього кроку прямий `select data from site_content` для anon і слухачів
-- закритий; вміст видає лише read_course_content() з перевіркою підписки.
-- ─────────────────────────────────────────────────────────────────────────────
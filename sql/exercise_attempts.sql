-- TopoLab 3D — Tabela de Telemetria Pedagógica (`exercise_attempts`)
-- Script idempotente: pode ser executado novamente no SQL Editor do Supabase com segurança.

create table if not exists public.exercise_attempts (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  username text not null default 'convidado',
  is_admin boolean not null default false,
  phase text not null check (phase in ('fase1', 'fase2')),
  mode text not null check (mode in ('revisao', 'exercicios')),
  category text not null,
  event_type text not null check (event_type in ('attempt', 'skip')),
  is_correct boolean not null default false,
  attempt_number integer not null default 1,
  error_code text,
  used_3d boolean not null default false,
  time_3d_ms integer not null default 0,
  used_mira_lens boolean not null default false,
  help_level text not null default 'none' check (help_level in ('none', 'hint', 'steps')),
  was_boomerang boolean not null default false,
  was_review_queue boolean not null default false,
  duration_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_ex_attempts_user_time on public.exercise_attempts (user_id, created_at desc);
create index if not exists idx_ex_attempts_phase_cat on public.exercise_attempts (phase, mode, category);

grant usage on schema public to anon, authenticated;
grant select, insert on public.exercise_attempts to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.exercise_attempts enable row level security;

drop policy if exists "Alunos inserem proprias tentativas" on public.exercise_attempts;
create policy "Alunos inserem proprias tentativas"
  on public.exercise_attempts for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Alunos leem proprias tentativas" on public.exercise_attempts;
create policy "Alunos leem proprias tentativas"
  on public.exercise_attempts for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "ADM le todas as tentativas" on public.exercise_attempts;
create policy "ADM le todas as tentativas"
  on public.exercise_attempts for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_admin = true
    )
  );

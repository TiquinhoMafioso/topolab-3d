-- TopoLab 3D — Adiciona a coluna best_streak (maior sequência de acertos seguidos)
-- na tabela public.profiles para exibição na coluna "MELHOR SEQ." do Ranking da Turma.
-- Seguro e idempotente: preserva todos os dados existentes (incluindo best_error_cm).

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS best_streak integer NOT NULL DEFAULT 0;

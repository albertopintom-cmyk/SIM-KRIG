-- Revisión manual requerida: no ejecutar automáticamente.
-- Elimina datos operativos del proyecto y conserva auth.users y user_profiles.
-- Ejecutar solo en el entorno que se desea reiniciar.

BEGIN;

DELETE FROM public.block_variables;
DELETE FROM public.cutoff_runs;
DELETE FROM public.estimation_blocks;
DELETE FROM public.drillholes;
DELETE FROM public.project_files;
DELETE FROM public.project_members;
DELETE FROM public.projects;

COMMIT;

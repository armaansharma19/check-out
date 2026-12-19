
BEGIN;

ALTER TABLE public.marts
ADD COLUMN mart_code VARCHAR(12) NOT NULL
DEFAULT upper(
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
);

ALTER TABLE public.marts
ADD CONSTRAINT marts_mart_code_format_check
CHECK (mart_code ~ '^[A-F0-9]{10}$');

CREATE UNIQUE INDEX marts_mart_code_unique_idx
ON public.marts (mart_code);

COMMIT;

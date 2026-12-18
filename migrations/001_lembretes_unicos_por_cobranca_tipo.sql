-- Impede mais de um lembrete do mesmo tipo para a mesma cobrança.
-- A migration falha com mensagem clara se já houver duplicatas.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.lembretes
        GROUP BY cobranca_id, tipo
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Existem lembretes duplicados por cobranca_id/tipo. Resolva-os antes de aplicar esta migration.';
    END IF;
END;
$$;

ALTER TABLE public.lembretes
ADD CONSTRAINT lembretes_cobranca_tipo_unique UNIQUE (cobranca_id, tipo);

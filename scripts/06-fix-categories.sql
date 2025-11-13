-- ============================
-- ARREGLAR TABLA CATEGORIES
-- Agregar columna is_active que falta
-- ============================

-- Agregar columna is_active a categories si no existe
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'categories' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE categories ADD COLUMN is_active boolean default true;
    END IF;<<<<<<<<<<<<<<ss<
END $$;

-- Agregar también display_order si se necesita
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'categories' AND column_name = 'display_order'
    ) THEN
        ALTER TABLE categories ADD COLUMN display_order integer default 0;
    END IF;
END $$;


-- Ejecuta este script en Supabase: SQL Editor → New query → Run
-- Tablas para SGP-EM (sin autenticación: políticas permisivas para rol anon)

-- Órdenes de producción
CREATE TABLE IF NOT EXISTS public.orders (
  id SERIAL PRIMARY KEY,
  code TEXT GENERATED ALWAYS AS ('ORD-' || LPAD(id::text, 3, '0')) STORED UNIQUE,
  product TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  start_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  priority TEXT NOT NULL DEFAULT 'Media' CHECK (priority IN ('Alta', 'Media', 'Baja')),
  status TEXT NOT NULL DEFAULT 'Pendiente' CHECK (status IN ('Pendiente', 'En Proceso', 'Terminado')),
  team TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Inventario de materiales
CREATE TABLE IF NOT EXISTS public.materials (
  id SERIAL PRIMARY KEY,
  code TEXT GENERATED ALWAYS AS ('MAT-' || LPAD(id::text, 3, '0')) STORED UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  current_stock NUMERIC NOT NULL DEFAULT 0,
  min_stock NUMERIC NOT NULL,
  max_stock NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  used_in_production NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Una sola fila de configuración (id = 1)
CREATE TABLE IF NOT EXISTS public.company_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  company_name TEXT NOT NULL DEFAULT 'ElectroMuebles SRL',
  ruc TEXT NOT NULL DEFAULT '20123456789',
  address TEXT NOT NULL DEFAULT 'Av. Industrial 1234, Lima',
  phone TEXT NOT NULL DEFAULT '+51 1 234 5678',
  notify_low_stock BOOLEAN NOT NULL DEFAULT true,
  notify_order_complete BOOLEAN NOT NULL DEFAULT true,
  notify_daily_report BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_all_orders" ON public.orders;
CREATE POLICY "anon_all_orders" ON public.orders FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_materials" ON public.materials;
CREATE POLICY "anon_all_materials" ON public.materials FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_all_company_settings" ON public.company_settings;
CREATE POLICY "anon_all_company_settings" ON public.company_settings FOR ALL TO anon USING (true) WITH CHECK (true);

-- Opcional: usuarios autenticados (por si más adelante activas auth en Supabase)
DROP POLICY IF EXISTS "auth_all_orders" ON public.orders;
CREATE POLICY "auth_all_orders" ON public.orders FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_all_materials" ON public.materials;
CREATE POLICY "auth_all_materials" ON public.materials FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_all_company_settings" ON public.company_settings;
CREATE POLICY "auth_all_company_settings" ON public.company_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Datos iniciales (solo si las tablas están vacías)
INSERT INTO public.company_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.orders (product, quantity, start_date, priority, status, team)
SELECT * FROM (VALUES
  ('Sofa Modular 3 Plazas', 5, '2024-01-15'::date, 'Alta', 'En Proceso', 'Equipo A'),
  ('Mesa de Comedor Rectangular', 10, '2024-01-14'::date, 'Media', 'Pendiente', 'Equipo B'),
  ('Escritorio Ejecutivo', 8, '2024-01-12'::date, 'Baja', 'Terminado', 'Equipo A'),
  ('Silla Ergonomica Premium', 20, '2024-01-16'::date, 'Alta', 'En Proceso', 'Equipo C'),
  ('Estante Modular', 15, '2024-01-13'::date, 'Media', 'Pendiente', 'Equipo B'),
  ('Cama King Size', 3, '2024-01-11'::date, 'Alta', 'Terminado', 'Equipo A'),
  ('Mesa de Centro', 12, '2024-01-17'::date, 'Baja', 'Pendiente', 'Equipo C')
) AS v(product, quantity, start_date, priority, status, team)
WHERE NOT EXISTS (SELECT 1 FROM public.orders LIMIT 1);

INSERT INTO public.materials (name, category, current_stock, min_stock, max_stock, unit, used_in_production)
SELECT * FROM (VALUES
  ('Madera de Roble', 'Madera', 45, 30, 200, 'm3', 155),
  ('Madera de Pino', 'Madera', 120, 50, 300, 'm3', 180),
  ('Tela Lino Gris', 'Telas', 8, 20, 100, 'm', 92),
  ('Tela Terciopelo Azul', 'Telas', 35, 15, 80, 'm', 45),
  ('Tornillos 4mm', 'Herrajes', 200, 500, 5000, 'pcs', 4800),
  ('Tornillos 6mm', 'Herrajes', 1500, 500, 5000, 'pcs', 3500),
  ('Espuma Alta Densidad', 'Rellenos', 50, 20, 150, 'kg', 100),
  ('Barniz Transparente', 'Acabados', 25, 10, 60, 'L', 35),
  ('Pegamento Industrial', 'Adhesivos', 12, 15, 50, 'L', 38)
) AS v(name, category, current_stock, min_stock, max_stock, unit, used_in_production)
WHERE NOT EXISTS (SELECT 1 FROM public.materials LIMIT 1);

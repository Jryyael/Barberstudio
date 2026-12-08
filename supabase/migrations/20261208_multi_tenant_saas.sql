-- Migración Multi-Tenant SaaS: Barberías con equipo + Barberos Independientes
-- Ejecutar en Supabase SQL Editor.

-- 1. Tabla public.barbershops
ALTER TABLE public.barbershops
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS is_solo boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS theme_config jsonb NOT NULL DEFAULT '{
    "primaryColor": "#D4AF37",
    "secondaryColor": "#18181B",
    "backgroundColor": "#09090B",
    "surfaceColor": "#121215",
    "textColor": "#FAFAFA",
    "fontHeading": "Oswald",
    "fontBody": "Inter",
    "borderRadius": "0.75rem",
    "heroTitle": "Estilo y Precisión en Cada Corte",
    "heroSubtitle": "Agenda tu cita en segundos con nuestros barberos expertos.",
    "slogan": "",
    "logoUrl": "",
    "heroImageUrl": ""
  }'::jsonb;

-- Backfill de id, name e is_solo en registros existentes
UPDATE public.barbershops
SET
  id = COALESCE(id, gen_random_uuid()),
  name = COALESCE(NULLIF(name, ''), business_name),
  is_solo = COALESCE(is_solo, mode = 'individual');

CREATE UNIQUE INDEX IF NOT EXISTS idx_barbershops_id_unique ON public.barbershops(id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_barbershops_slug_unique ON public.barbershops(slug);

-- 2. Tabla public.barbers
ALTER TABLE public.barbers
  ADD COLUMN IF NOT EXISTS barbershop_id uuid,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS pin text,
  ADD COLUMN IF NOT EXISTS avatar_url text;

-- Sincronizar barbershop_id desde barbershops.slug
UPDATE public.barbers b
SET
  barbershop_id = s.id,
  avatar_url = COALESCE(NULLIF(b.avatar_url, ''), b.photo_url)
FROM public.barbershops s
WHERE b.barbershop_slug = s.slug AND (b.barbershop_id IS NULL OR b.avatar_url IS NULL);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_barbers_barbershop_id'
  ) THEN
    ALTER TABLE public.barbers
      ADD CONSTRAINT fk_barbers_barbershop_id
      FOREIGN KEY (barbershop_id) REFERENCES public.barbershops(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_barbers_phone_pin ON public.barbers(phone, pin);
CREATE UNIQUE INDEX IF NOT EXISTS idx_barbers_shop_phone_unique
  ON public.barbers(barbershop_slug, phone)
  WHERE phone IS NOT NULL AND phone <> '';

-- 3. RLS en barbershops y barbers
ALTER TABLE public.barbershops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica barbershops" ON public.barbershops;
CREATE POLICY "Lectura publica barbershops"
  ON public.barbershops FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Gestion barbershops" ON public.barbershops;
CREATE POLICY "Gestion barbershops"
  ON public.barbershops FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Lectura publica barbers" ON public.barbers;
CREATE POLICY "Lectura publica barbers"
  ON public.barbers FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Gestion barbers" ON public.barbers;
CREATE POLICY "Gestion barbers"
  ON public.barbers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Lectura publica services" ON public.barber_services;
CREATE POLICY "Lectura publica services"
  ON public.barber_services FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Gestion services" ON public.barber_services;
CREATE POLICY "Gestion services"
  ON public.barber_services FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Lectura publica appointments" ON public.appointments;
CREATE POLICY "Lectura publica appointments"
  ON public.appointments FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Gestion appointments" ON public.appointments;
CREATE POLICY "Gestion appointments"
  ON public.appointments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Lectura publica blocked_slots" ON public.blocked_slots;
CREATE POLICY "Lectura publica blocked_slots"
  ON public.blocked_slots FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Gestion blocked_slots" ON public.blocked_slots;
CREATE POLICY "Gestion blocked_slots"
  ON public.blocked_slots FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

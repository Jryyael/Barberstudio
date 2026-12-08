-- Migración: Soporte White-Label (theme_config jsonb) en public.barbershops
-- Ejecutar en Supabase SQL Editor si aún no existe la columna theme_config.

ALTER TABLE public.barbershops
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

-- Asegurar que RLS esté habilitado en barbershops
ALTER TABLE public.barbershops ENABLE ROW LEVEL SECURITY;

-- Política pública de lectura (clientes pueden leer configuración visual y datos del negocio)
DROP POLICY IF EXISTS "Permitir lectura publica de barbershops y theme_config" ON public.barbershops;
CREATE POLICY "Permitir lectura publica de barbershops y theme_config"
  ON public.barbershops
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Política de actualización para dueños/administradores
-- Si usas Supabase Auth con user_id/owner_id puedes restringirlo con USING (auth.uid() = owner_id).
-- Como BARBER STUDIO valida actualmente al dueño mediante PIN administrativo en el panel,
-- habilitamos UPDATE explícito para clientes autenticados y rol anon sobre barbershops.
DROP POLICY IF EXISTS "Permitir actualizacion de theme_config en barbershops" ON public.barbershops;
CREATE POLICY "Permitir actualizacion de theme_config en barbershops"
  ON public.barbershops
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Valores admitidos por sus propios CHECK no cabian en la columna
-- (REBA, RULA, documentos de contratistas y canal directo LOPDP fallaban con 500).
ALTER TABLE evaluaciones_reba
  ALTER COLUMN brazo_derecho TYPE VARCHAR(50),
  ALTER COLUMN brazo_izquierdo TYPE VARCHAR(50);
ALTER TABLE evaluaciones_rula
  ALTER COLUMN grupo_a_fuerza_carga TYPE VARCHAR(50),
  ALTER COLUMN grupo_b_fuerza_carga TYPE VARCHAR(50);
ALTER TABLE contratistas_documentos ALTER COLUMN tipo TYPE VARCHAR(50);
ALTER TABLE solicitudes_titular ALTER COLUMN origen TYPE VARCHAR(50);
ALTER TABLE restricciones_medicas_historial ALTER COLUMN accion TYPE VARCHAR(50);
ALTER TABLE normativas_sisso ALTER COLUMN estado TYPE VARCHAR(50);

INSERT INTO schema_migrations (version) VALUES ('104_ampliar_varchar_valores_permitidos')
ON CONFLICT (version) DO NOTHING;

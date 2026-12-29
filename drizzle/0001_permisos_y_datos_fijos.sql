-- Escrita a mano. La ejecuta mero_migrador, dueño de las tablas.

-- Permisos de la aplicación. Las tablas futuras reciben los mismos por defecto.
GRANT USAGE ON SCHEMA public TO mero_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO mero_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mero_app;--> statement-breakpoint

-- Bitácoras: solo leer y agregar.
REVOKE UPDATE, DELETE ON cambios, eventos_seguridad FROM mero_app;--> statement-breakpoint
-- Filas fijas: la aplicación no agrega ni quita puestos ni ajustes.
REVOKE INSERT, DELETE ON destacados, ajustes FROM mero_app;--> statement-breakpoint
-- Una categoría nueva es una migración, porque lleva su propia escena.
REVOKE INSERT, UPDATE, DELETE ON categorias, catalogo_publico FROM mero_app;--> statement-breakpoint
-- Para que `pnpm db:verificar` compruebe que la base está al día.
GRANT USAGE ON SCHEMA drizzle TO mero_app;--> statement-breakpoint
GRANT SELECT ON ALL TABLES IN SCHEMA drizzle TO mero_app;--> statement-breakpoint

INSERT INTO categorias (id, nombre, nombre_corto, frase, ancho_caja_inicial, orden) VALUES
  ('procesadores', 'Procesadores',        'Procesadores', 'un procesador',             15, 1),
  ('graficas',     'Tarjetas gráficas',   'Gráficas',     'una tarjeta gráfica',       40, 2),
  ('placas',       'Placas madre',        'Placas',       'una placa madre',           25, 3),
  ('memoria',      'Memoria y discos',    'Memoria',      'memoria o un disco',        25, 4),
  ('monitores',    'Monitores',           'Monitores',    'un monitor',                38, 5),
  ('perifericos',  'Periféricos',         'Periféricos',  'un periférico',             20, 6),
  ('gabinetes',    'Gabinetes y fuentes', 'Gabinetes',    'un gabinete o una fuente',  24, 7),
  ('redes',        'Redes y WiFi',        'Redes',        'algo para la red',          30, 8);--> statement-breakpoint
INSERT INTO destacados (puesto) SELECT generate_series(1, 5);--> statement-breakpoint
INSERT INTO ajustes (id) VALUES (1);

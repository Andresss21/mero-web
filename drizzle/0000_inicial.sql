CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "eventos_seguridad" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"tipo" text NOT NULL,
	"usuario_id" text,
	"ip" "inet",
	"detalle" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"impersonated_by" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "two_factor" (
	"id" text PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"verified" boolean DEFAULT true,
	"failed_verification_count" integer DEFAULT 0,
	"locked_until" timestamp with time zone,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp with time zone,
	"two_factor_enabled" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fotos" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"almacen" text NOT NULL,
	"ruta_grande" text NOT NULL,
	"ruta_chica" text NOT NULL,
	"ancho" integer NOT NULL,
	"alto" integer NOT NULL,
	"credito" text,
	"credito_url" text,
	"libre_desde" timestamp with time zone,
	CONSTRAINT "fotos_ruta_grande_unica" UNIQUE("ruta_grande"),
	CONSTRAINT "fotos_ruta_chica_unica" UNIQUE("ruta_chica"),
	CONSTRAINT "fotos_almacen" CHECK ("fotos"."almacen" in ('blob', 'ejemplo')),
	CONSTRAINT "fotos_ancho" CHECK ("fotos"."ancho" > 0),
	CONSTRAINT "fotos_alto" CHECK ("fotos"."alto" > 0)
);
--> statement-breakpoint
CREATE TABLE "ajustes" (
	"id" smallint PRIMARY KEY NOT NULL,
	"inventario_activo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "ajustes_una_fila" CHECK ("ajustes"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "cambios" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"operacion" text NOT NULL,
	"formato" smallint DEFAULT 1 NOT NULL,
	"resumen" text NOT NULL,
	"antes" jsonb NOT NULL,
	"despues" jsonb NOT NULL,
	"actor_tipo" text NOT NULL,
	"usuario_id" text,
	"actor_nombre" text NOT NULL,
	"revierte_id" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cambios_revierte_unico" UNIQUE("revierte_id"),
	CONSTRAINT "cambios_actor_tipo" CHECK ("cambios"."actor_tipo" in ('persona', 'sistema', 'integracion'))
);
--> statement-breakpoint
CREATE TABLE "categorias" (
	"id" text PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"nombre_corto" text NOT NULL,
	"frase" text NOT NULL,
	"ancho_caja_inicial" smallint NOT NULL,
	"orden" smallint NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	CONSTRAINT "categorias_id" CHECK ("categorias"."id" ~ '^[a-z][a-z0-9_]{1,39}$'),
	CONSTRAINT "categorias_nombre" CHECK (btrim("categorias"."nombre") <> ''),
	CONSTRAINT "categorias_nombre_corto" CHECK (btrim("categorias"."nombre_corto") <> ''),
	CONSTRAINT "categorias_frase" CHECK (btrim("categorias"."frase") <> ''),
	CONSTRAINT "categorias_ancho_caja" CHECK ("categorias"."ancho_caja_inicial" between 8 and 55)
);
--> statement-breakpoint
CREATE TABLE "marcas" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"nombre" text NOT NULL,
	"clave" text NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "marcas_clave_unica" UNIQUE("clave"),
	CONSTRAINT "marcas_nombre" CHECK ("marcas"."nombre" = btrim("marcas"."nombre") and btrim("marcas"."nombre") <> '' and char_length("marcas"."nombre") <= 60),
	CONSTRAINT "marcas_clave" CHECK ("marcas"."clave" ~ '^[a-z0-9]+$')
);
--> statement-breakpoint
CREATE TABLE "productos" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"marca_id" uuid,
	"descripcion" text DEFAULT '' NOT NULL,
	"categoria_id" text NOT NULL,
	"foto_id" uuid,
	"precio_centavos" integer,
	"descuento_centavos" integer,
	"descuento_fin" timestamp with time zone,
	"color" text DEFAULT 'azul' NOT NULL,
	"ancho_caja" smallint NOT NULL,
	"en_catalogo" boolean DEFAULT false NOT NULL,
	"posicion" integer NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "productos_foto_unica" UNIQUE("foto_id"),
	CONSTRAINT "productos_id_en_catalogo" UNIQUE("id","en_catalogo"),
	CONSTRAINT "productos_nombre" CHECK (btrim("productos"."nombre") <> '' and char_length("productos"."nombre") <= 120),
	CONSTRAINT "productos_descripcion" CHECK (char_length("productos"."descripcion") <= 500),
	CONSTRAINT "productos_precio" CHECK ("productos"."precio_centavos" > 0),
	CONSTRAINT "productos_descuento" CHECK ("productos"."descuento_centavos" > 0),
	CONSTRAINT "productos_color" CHECK ("productos"."color" in ('azul', 'rosa', 'azul_claro', 'blanco')),
	CONSTRAINT "productos_ancho_caja" CHECK ("productos"."ancho_caja" between 8 and 55),
	CONSTRAINT "productos_fin_con_descuento" CHECK ("productos"."descuento_fin" is null or "productos"."descuento_centavos" is not null),
	CONSTRAINT "productos_publicable" CHECK (not "productos"."en_catalogo" or ("productos"."foto_id" is not null and "productos"."precio_centavos" is not null))
);
--> statement-breakpoint
CREATE TABLE "consulta_productos" (
	"consulta_id" uuid NOT NULL,
	"linea" smallint NOT NULL,
	"producto_id" uuid,
	"nombre" text NOT NULL,
	"precio_centavos" integer NOT NULL,
	"cantidad" smallint NOT NULL,
	CONSTRAINT "consulta_productos_pkey" PRIMARY KEY("consulta_id","linea"),
	CONSTRAINT "consulta_productos_cantidad" CHECK ("consulta_productos"."cantidad" between 1 and 9)
);
--> statement-breakpoint
CREATE TABLE "consultas" (
	"id" uuid PRIMARY KEY NOT NULL,
	"codigo" text NOT NULL,
	"via" text NOT NULL,
	"total_centavos" integer,
	"busca" text,
	"uso" text,
	"monto_centavos" integer,
	"categoria_id" text,
	"termino" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "consultas_codigo_unico" UNIQUE("codigo"),
	CONSTRAINT "consultas_codigo" CHECK ("consultas"."codigo" ~ '^M-[2-9A-HJKMNP-TV-Z]{5}$'),
	CONSTRAINT "consultas_via" CHECK ("consultas"."via" in ('caja', 'presupuesto', 'otro_modelo', 'contacto')),
	CONSTRAINT "consultas_total" CHECK ("consultas"."total_centavos" >= 0),
	CONSTRAINT "consultas_busca" CHECK (char_length("consultas"."busca") <= 60),
	CONSTRAINT "consultas_uso" CHECK (char_length("consultas"."uso") <= 60),
	CONSTRAINT "consultas_monto" CHECK ("consultas"."monto_centavos" > 0),
	CONSTRAINT "consultas_termino" CHECK (char_length("consultas"."termino") <= 60)
);
--> statement-breakpoint
CREATE TABLE "eventos" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tipo" text NOT NULL,
	"termino" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "eventos_tipo" CHECK ("eventos"."tipo" in ('caja_iniciada', 'busqueda_sin_resultado')),
	CONSTRAINT "eventos_termino" CHECK (char_length("eventos"."termino") <= 60),
	CONSTRAINT "eventos_termino_solo_en_busqueda" CHECK (("eventos"."tipo" = 'busqueda_sin_resultado') = ("eventos"."termino" is not null))
);
--> statement-breakpoint
CREATE TABLE "existencias" (
	"producto_id" uuid PRIMARY KEY NOT NULL,
	"unidades" integer NOT NULL,
	CONSTRAINT "existencias_unidades" CHECK ("existencias"."unidades" >= 0)
);
--> statement-breakpoint
CREATE TABLE "destacados" (
	"puesto" smallint PRIMARY KEY NOT NULL,
	"producto_id" uuid,
	"en_catalogo" boolean DEFAULT true NOT NULL,
	CONSTRAINT "destacados_producto_unico" UNIQUE("producto_id"),
	CONSTRAINT "destacados_puesto" CHECK ("destacados"."puesto" between 1 and 5),
	CONSTRAINT "destacados_en_catalogo" CHECK ("destacados"."en_catalogo")
);
--> statement-breakpoint
CREATE TABLE "producto_costos" (
	"producto_id" uuid PRIMARY KEY NOT NULL,
	"costo_centavos" integer,
	"envio_centavos" integer,
	"regla_id" uuid,
	"valor_propio" integer,
	CONSTRAINT "producto_costos_costo" CHECK ("producto_costos"."costo_centavos" > 0),
	CONSTRAINT "producto_costos_envio" CHECK ("producto_costos"."envio_centavos" >= 0),
	CONSTRAINT "producto_costos_valor_propio" CHECK ("producto_costos"."valor_propio" >= 0),
	CONSTRAINT "producto_costos_valor_con_regla" CHECK ("producto_costos"."regla_id" is not null or "producto_costos"."valor_propio" is null)
);
--> statement-breakpoint
CREATE TABLE "reglas_precio" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"tipo" text NOT NULL,
	"valor" integer NOT NULL,
	"valor_por_producto" boolean NOT NULL,
	"incluye_envio" boolean NOT NULL,
	"terminacion" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reglas_precio_nombre" CHECK (btrim("reglas_precio"."nombre") <> '' and char_length("reglas_precio"."nombre") <= 60),
	CONSTRAINT "reglas_precio_tipo" CHECK ("reglas_precio"."tipo" in ('porcentaje', 'monto')),
	CONSTRAINT "reglas_precio_valor" CHECK ("reglas_precio"."valor" >= 0),
	CONSTRAINT "reglas_precio_terminacion" CHECK ("reglas_precio"."terminacion" in ('exacta', '95', '99'))
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eventos_seguridad" ADD CONSTRAINT "eventos_seguridad_usuario" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "two_factor" ADD CONSTRAINT "two_factor_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cambios" ADD CONSTRAINT "cambios_usuario" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cambios" ADD CONSTRAINT "cambios_revierte" FOREIGN KEY ("revierte_id") REFERENCES "public"."cambios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "productos" ADD CONSTRAINT "productos_marca" FOREIGN KEY ("marca_id") REFERENCES "public"."marcas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "productos" ADD CONSTRAINT "productos_categoria" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "productos" ADD CONSTRAINT "productos_foto" FOREIGN KEY ("foto_id") REFERENCES "public"."fotos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consulta_productos" ADD CONSTRAINT "consulta_productos_consulta" FOREIGN KEY ("consulta_id") REFERENCES "public"."consultas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consulta_productos" ADD CONSTRAINT "consulta_productos_producto" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consultas" ADD CONSTRAINT "consultas_categoria" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "existencias" ADD CONSTRAINT "existencias_producto" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destacados" ADD CONSTRAINT "destacados_producto_en_catalogo" FOREIGN KEY ("producto_id","en_catalogo") REFERENCES "public"."productos"("id","en_catalogo") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "producto_costos" ADD CONSTRAINT "producto_costos_producto" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "producto_costos" ADD CONSTRAINT "producto_costos_regla" FOREIGN KEY ("regla_id") REFERENCES "public"."reglas_precio"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_por_usuario" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_por_usuario" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "two_factor_por_secreto" ON "two_factor" USING btree ("secret");--> statement-breakpoint
CREATE INDEX "two_factor_por_usuario" ON "two_factor" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_por_identificador" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "productos_categoria_posicion" ON "productos" USING btree ("categoria_id","posicion");--> statement-breakpoint
CREATE INDEX "productos_por_marca" ON "productos" USING btree ("marca_id");--> statement-breakpoint
CREATE INDEX "consulta_productos_por_producto" ON "consulta_productos" USING btree ("producto_id");--> statement-breakpoint
CREATE INDEX "consultas_por_fecha" ON "consultas" USING btree ("creada_en");--> statement-breakpoint
CREATE INDEX "eventos_por_tipo_y_fecha" ON "eventos" USING btree ("tipo","creado_en");--> statement-breakpoint
CREATE INDEX "producto_costos_por_regla" ON "producto_costos" USING btree ("regla_id");--> statement-breakpoint
CREATE VIEW "public"."catalogo_publico" AS (select "productos"."id", "productos"."nombre", "productos"."marca_id", "marcas"."nombre" as "marca_nombre", "productos"."descripcion", "productos"."categoria_id", "productos"."precio_centavos", "productos"."descuento_centavos", "productos"."descuento_fin", "productos"."color", "productos"."ancho_caja", "productos"."posicion", "fotos"."almacen", "fotos"."ruta_grande", "fotos"."ruta_chica", "fotos"."ancho", "fotos"."alto", "fotos"."credito", "fotos"."credito_url", "destacados"."puesto" from "productos" inner join "fotos" on "fotos"."id" = "productos"."foto_id" left join "marcas" on "marcas"."id" = "productos"."marca_id" left join "destacados" on "destacados"."producto_id" = "productos"."id" where "productos"."en_catalogo" = true);
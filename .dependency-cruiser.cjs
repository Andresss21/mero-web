/** Límites que protegen datos. Si se mueve una carpeta, se actualiza su ruta aquí en el mismo cambio. */
const privado =
  '^src/(modulos|operaciones|calculo|entradas/panel|lecturas/(panel|metricas)|componentes/panel|compartido/tipos/panel)'

module.exports = {
  forbidden: [
    {
      name: 'modulo-no-importa-modulo',
      comment:
        'Los módulos se combinan en operaciones/. Solo un esquema.ts puede importar otro, por las claves foráneas.',
      severity: 'error',
      from: { path: '^src/modulos/([^/]+)/', pathNot: 'esquema\\.ts$' },
      to: { path: '^src/modulos/([^/]+)/', pathNot: '^src/modulos/$1/' },
    },
    {
      name: 'esquema-solo-importa-esquema',
      severity: 'error',
      from: { path: '^src/modulos/([^/]+)/esquema\\.ts$' },
      to: { path: '^src/modulos/', pathNot: ['^src/modulos/$1/', '/esquema\\.ts$'] },
    },
    {
      name: 'solo-index-desde-fuera',
      comment: 'lecturas/ también puede usar esquema.ts, porque une tablas de varios módulos.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/(modulos|lecturas)/' },
      to: { path: '^src/modulos/[^/]+/(?!index\\.ts$)' },
    },
    {
      name: 'lecturas-solo-index-o-esquema',
      severity: 'error',
      from: { path: '^src/lecturas/' },
      to: { path: '^src/modulos/[^/]+/(?!(index|esquema)\\.ts$)' },
    },
    {
      name: 'pagina-sin-datos-privados',
      severity: 'error',
      from: { path: '^src/(app/\\(publico\\)|componentes/publico)/' },
      to: { path: privado },
    },
    {
      name: 'rutas-publicas-solo-registran-consultas',
      severity: 'error',
      from: { path: '^src/(entradas/publico|app/api/publico|lecturas/publica)' },
      to: { path: privado, pathNot: '^src/modulos/((consultas|archivos)/index|catalogo/esquema)\\.ts$' },
    },
    {
      name: 'compartido-no-depende-de-nadie',
      severity: 'error',
      from: { path: '^src/compartido/' },
      to: { path: '^src/', pathNot: '^src/compartido/' },
    },
    {
      name: 'componentes-sin-servidor',
      severity: 'error',
      from: { path: '^src/componentes/' },
      to: { path: '^src/(modulos|operaciones|lecturas|infraestructura|seguridad)/' },
    },
    {
      name: 'capas-hacia-abajo',
      severity: 'error',
      from: { path: '^src/(modulos|infraestructura)/' },
      to: { path: '^src/(app|entradas|operaciones|lecturas|componentes)/' },
    },
    {
      name: 'vercel-solo-en-infraestructura',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/infraestructura/' },
      to: { path: 'node_modules/@vercel/' },
    },
    {
      name: 'better-auth-solo-en-acceso',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/modulos/acceso/' },
      to: { path: 'node_modules/better-auth/' },
    },
    { name: 'sin-ciclos', severity: 'error', from: { path: '^src/' }, to: { circular: true } },
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    doNotFollow: { path: 'node_modules' },
  },
}

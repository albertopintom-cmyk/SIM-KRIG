# SIM-KRIG Project Memory

Registro único de continuidad del proyecto. Las sesiones se agregan en orden cronológico; las entradas previas se conservan y las decisiones posteriores reemplazadas se dejan identificadas para mantener trazabilidad. Las etiquetas **Confirmado**, **Supuesto / no verificado**, **Reemplazada** y **Pendiente** distinguen el nivel de certeza y vigencia de cada dato.

## Estado del proyecto

- **Confirmado:** El proyecto fue iniciado y su definición conceptual inicial fue aprobada en la bitácora 001 del 31-10-2026.
- **Confirmado:** SIM-KRIG es una plataforma web de simulación y evaluación de recursos minerales basada en proyectos.
- **Confirmado:** La arquitectura real implementada utiliza GitHub, Vercel, Next.js con TypeScript y App Router, Tailwind CSS, Supabase, PostgreSQL y despliegue de producción en `sim-krig.vercel.app`.
- **Confirmado:** El módulo inicial vigente es Datos.
- **SUSPENDIDO:** Polígonos de Influencia queda fuera de la planificación activa. Motivo: metodología en revisión. Se mantendrá como antecedente histórico y código potencialmente reutilizable hasta completar la revisión de normativa, estándares de estimación y definición oficial del flujo geoestadístico.
- **Pendiente:** La metodología geoestadística oficial está por definirse después de esa revisión. No se ha seleccionado ni incorporado una metodología sustituta.
- **Reemplazada:** La prioridad inicial de iniciar por la generación de polígonos de influencia fue reemplazada por una arquitectura centrada en proyectos y por el módulo funcional Datos.
- **Confirmado:** El flujo objetivo vigente es Proyecto → Datos → Tablas → Visualización → Geoestadística (metodología oficial pendiente) → Recursos → Reportes.
- **Confirmado:** Se implementó Supabase Auth con login, logout, perfiles de usuario, navegación por roles y separación de espacios administrativos y de proyectos.
- **Confirmado:** El modelo oficial vigente de roles es `admin`, `leader` y `user`, organizado jerárquicamente como Admin → Leader → User.
- **Confirmado:** El control de acceso utiliza RLS y la función `can_access_project()` para integrar proyectos, archivos, sondajes, bloques y variables.
- **Pendiente:** Completar la migración de la interfaz administrativa existente desde `student_group` hacia `leader` y la validación extremo a extremo de su funcionamiento.

## Decisiones confirmadas

- SIM-KRIG será una plataforma web de simulación y evaluación de recursos minerales; no estará dirigida exclusivamente a estudiantes.
- El público considerado incluye estudiantes, docentes, geólogos, ingenieros de minas, consultores, empresas mineras y otras personas interesadas en metodologías de estimación de recursos.
- **Confirmado:** Ningún cálculo o metodología existirá fuera de un proyecto.
- **Reemplazada:** El diseño inicial basado en módulos metodológicos visibles desde la página principal fue reemplazado por navegación centrada en proyectos.
- **Confirmado:** El módulo funcional inicial vigente es Datos, responsable de carga, validación, visualización inicial y gestión de archivos.
- **SUSPENDIDO:** Polígonos de Influencia no forma parte del roadmap vigente. La decisión no selecciona ni condiciona desarrollos futuros a un método alternativo.
- **Confirmado:** La entidad principal de datos para la interfaz de sondajes es `Drillhole`.
- **Confirmado:** La importación Excel de sondajes se realiza en cliente con SheetJS.
- **Confirmado:** El flujo docente previsto para cálculo será Datos → Tablas → Visualización → Geoestadística (método oficial pendiente de definición) → Recursos.
- **Confirmado:** Los bloques de estimación constituyen una unidad de estimación almacenada mediante `estimation_blocks` y `block_variables`.
- **Confirmado:** Las variables de un bloque pueden incluir Potencia, Densidad, Ley, Volumen, Tonelaje y Metal Fino.
- **Confirmado:** El modelo oficial de usuarios es `admin`, `leader` y `user`.
- **Confirmado:** `created_by` trazará la propiedad de usuarios y `owner_id` la propiedad de proyectos.
- **Confirmado:** La administración futura reutilizará `/admin/groups`, `/api/admin/groups`, `GroupCreationForm` y `GroupManagement`, migrando conceptualmente su contenido desde grupos hacia Leaders.
- **Arquitectura aprobada pendiente de implementación:** El rol `leader` tendrá un Dashboard Leader en `/leader`, limitado a usuarios creados por el Leader y proyectos propios.
- **Confirmado:** El Dashboard Leader contendrá las tarjetas Usuarios, Proyectos y Avance. Usuarios permitirá crear role=`user`, editar usuarios donde `created_by = auth.uid()`, activar/desactivar usuarios propios y restablecer contraseñas propias. Proyectos permitirá crear, editar y consultar estado de proyectos donde `owner_id = auth.uid()`. Avance permitirá consultar avance y estadísticas de proyectos propios.
- **Confirmado:** El Dashboard Leader no administra Admins ni otros Leaders, no visualiza usuarios ajenos ni proyectos ajenos y no tiene acceso global. El modelo vigente será: admin con acceso global, leader con usuarios propios y proyectos propios, y user con proyectos asignados mediante `project_members`.
- **Arquitectura aprobada pendiente de implementación:** El acceso de `user` será Login User → `/my-projects` → listado de proyectos asignados → Abrir Proyecto → `/project/[id]`. No tendrá redirección automática a un único proyecto.
- **Confirmado como modelo objetivo:** Un usuario puede pertenecer a múltiples proyectos y un proyecto puede contener múltiples usuarios. `project_members` debe utilizar `PRIMARY KEY (user_id, project_id)`, eliminando el supuesto de `1 usuario → 1 proyecto`.
- **Estado del repositorio verificado en sesión 010:** Las migraciones anteriores aún imponían `user_id` y `project_id` únicos por separado. Se añadió una migración para cambiar a la clave primaria compuesta; su aplicación en la instancia activa de Supabase todavía no está verificada.
- **Impacto arquitectónico confirmado:** `app/page.tsx` deberá dejar de usar `maybeSingle()` para resolver la asignación de proyectos. Debe implementarse `/my-projects`. Leader → Usuarios y Admin → Usuarios deberán evolucionar a asignaciones múltiples.

## Implementaciones validadas

- **Validado:** Repositorio GitHub operativo, pipeline GitHub → Vercel, aplicación Next.js desplegada y Supabase/PostgreSQL operativos.
- **Validado:** Gestión dinámica de proyectos y navegación `/project/[id]`.
- **Validado:** Módulo Datos, carga masiva de Excel, vista previa, validación de columnas y resumen de sondajes.
- **Validado históricamente; no activo:** Gestión manual de sondajes, visualización en canvas SVG, asociación con polígonos y Auto-Fit Extents.
- **Validado:** Importación e integración de sondajes reales y visualización espacial.
- **Validado:** Generación automática de bloques rectangulares a partir de una malla de cuatro sondajes vecinos.
- **Validado:** Cálculo de Potencia, Densidad, Ley, Volumen, Tonelaje y Metal Fino.
- **Validado:** Generación sintética de 16 bloques desde una malla de 25 sondajes.
- **Validado:** Infraestructura SQL de `estimation_blocks`, `block_variables` y la función RPC `save_estimation_blocks`.
- **Validado parcialmente:** Persistencia y recarga de bloques desde la interfaz web; la validación extremo a extremo sigue pendiente.
- **Validado:** Supabase Auth SSR, cookies, login, logout, `user_profiles` y memoización de perfil mediante `getCurrentProfile()`.
- **Validado parcialmente:** Navegación administrativa por roles y gestión de proyectos/grupos.
- **Validado:** Vista administrativa `/admin/projects/[id]` con metadatos, miembros, archivos y bloques.
- **Validado:** Arquitectura RLS para usuarios, proyectos y membresías, e integración de tablas metodológicas con `can_access_project()`.
- **Pendiente:** Migración funcional completa de la interfaz heredada de grupos hacia Leaders.

## Módulos en desarrollo

- **Datos — implementado y operativo con validación pendiente en persistencia de algunos flujos.**
  - Importación Excel con SheetJS.
  - Registro y visualización de archivos.
  - Tabla resumen de sondajes.
  - Gestión de campos reales de sondajes.
- **Visualización — implementada parcialmente.**
  - Canvas SVG de sondajes.
  - Vista espacial con ajuste automático de extensión.
  - Mapa temático de bloques con selección dinámica de variables.
- **Bloques — implementada infraestructura y generación, pendiente validación integral de persistencia.**
  - Generación rectangular desde cuatro sondajes vecinos.
  - Cálculo de variables básicas y derivadas.
  - Persistencia en `estimation_blocks` y `block_variables`.
  - Persistencia desde interfaz y recarga entre sesiones pendientes de validación completa.
- **Administración — infraestructura heredada implementada, migraciones y dashboard pendientes.**
  - Rutas existentes: `/admin/groups`, `/admin/projects`, `/admin/progress` y `/admin/projects/[id]`.
  - APIs existentes bajo `/api/admin/groups` y `/api/admin/projects`.
  - Componentes existentes: `GroupCreationForm` y `GroupManagement`.
  - Migración funcional desde `student_group` hacia `leader` pendiente.
  - Dashboard Leader `/leader` aprobado, pendiente de implementación, con Usuarios, Proyectos y Avance limitados por `created_by`, `owner_id` y `project_members`.
- **Arquitectura de Usuario aprobada pendiente de implementación — `/my-projects`.**
  - Login de `user` → listado de proyectos asignados.
  - Cada proyecto tendrá nombre, descripción, estado y acción Abrir Proyecto.
  - El encabezado mostrará Mis Proyectos y Cerrar sesión.
  - La navegación no asumirá una única asignación ni redirigirá automáticamente a `/project/[id]`.
- **Recursos — no iniciado en estado funcional completo.**
  - Pendientes: análisis económico por ley de corte y curvas tonelaje-ley.
- **Metodología geoestadística — SUSPENDIDO; definición pendiente.**
  - Motivo: metodología en revisión.
  - Decisión: fuera de la planificación activa hasta completar la revisión de normativa, estándares de estimación y definición oficial del flujo geoestadístico.
  - Las propuestas metodológicas de sesiones anteriores se conservan solo como antecedentes; no son etapas obligatorias ni roadmap vigente.
  - No se ha incorporado una metodología de reemplazo.

## Pendientes prioritarios

1. Migrar la administración existente desde `student_group` hacia `leader`, reutilizando `/admin/groups`, `/api/admin/groups`, `GroupCreationForm` y `GroupManagement`.
2. Actualizar los componentes y APIs administrativos heredados para reflejar el modelo oficial `admin`, `leader`, `user`.
3. Corregir las migraciones históricas del repositorio que todavía utilizan `student_group`.
4. Completar la validación extremo a extremo de persistencia y recarga de bloques desde la interfaz hacia Supabase.
5. Resolver el error restante detectado en las pruebas finales de la etapa Bloques.
6. Validar completamente el acceso de usuarios `user` a sus proyectos asignados.
7. Configurar y validar `SUPABASE_SERVICE_ROLE_KEY` en Vercel para operaciones administrativas privilegiadas.
8. Implementar formalmente el módulo Administración de Usuarios dentro de la infraestructura existente.
9. Implementar análisis económico por ley de corte y curvas tonelaje-ley después de finalizar la migración administrativa y validar bloques.
10. Implementar el Dashboard Leader en `/leader`, con usuarios propios, proyectos propios y avance propio conforme a la arquitectura aprobada.
11. **Parcialmente implementado:** Leader → Usuarios admite asignaciones múltiples en código. Aplicar y verificar la migración N:N en Supabase; completar la adaptación de Admin → Usuarios y `/my-projects` y validar el flujo integral.
12. Revisar normativa y estándares de estimación para definir oficialmente la metodología geoestadística; no activar Polígonos de Influencia ni seleccionar reemplazos antes de esa definición.

## Riesgos y limitaciones conocidas

- **Riesgo de seguridad:** Las migraciones históricas del repositorio todavía contienen referencias a `student_group`, mientras la arquitectura vigente ya adopta `leader` y `user`; no deben interpretarse como modelo actual.
- **Riesgo de autenticación administrativa:** Las operaciones administrativas con cliente privilegiado dependen de `SUPABASE_SERVICE_ROLE_KEY`; su ausencia impide operar correctamente los módulos administrativos basados en ese cliente.
- **Riesgo de despliegue:** Los cambios de variables de entorno deben mantenerse sincronizados entre Supabase, Next.js y Vercel.
- **Riesgo de acceso:** El acceso extremo a extremo de los usuarios asignados a proyectos requiere evidencia observable sobre sesión real, políticas desplegadas y lectura de `project_members`.
- **Riesgo de persistencia:** Persistencia y recarga de bloques desde la interfaz aún no están completamente validadas.
- **Riesgo metodológico:** La generación docente inicial utiliza bloques rectangulares derivados de cuatro sondajes vecinos y promedios simples; no debe confundirse con métodos profesionales más complejos.
- **Estado metodológico confirmado:** La metodología geoestadística está en revisión. No hay un método oficial definido; las referencias de métodos previos en el historial son antecedentes, no compromisos de implementación.
- **Limitación de validación vigente:** El checkout principal aún usa Next.js 16.4.3 y su build termina con una alerta fatal de seguridad hasta integrar la actualización aislada. El lint global reporta 23 errores y 2 advertencias en archivos no modificados: `app/admin/progress/page.tsx`, `app/admin/projects/page.tsx` y `components/admin/GroupManagement.tsx`.
- **Actualización de seguridad aislada:** Se verificó Next.js 16.5.1 en el worktree de la rama `copilot/next-security-upgrade-20261208`, commit `9f16d4f`. TypeScript y build completaron; el cambio aún no se integró al checkout principal. `npm audit --omit=dev` reportó 0 vulnerabilidades de producción; el audit total incluye 8 vulnerabilidades de desarrollo.
- **Limitación de RLS:** Las rutas históricas y componentes todavía representan la arquitectura anterior basada en grupos; la interfaz no debe considerarse migrada hasta completar su actualización.
- **Limitación de datos:** En la sesión 009 se dejó la base limpia con únicamente el usuario administrador; la operación deberá iniciar con recreación controlada de Leaders y Users.
- **Limitación de esquema:** La nueva migración N:N está en el repositorio, pero no se verificó su aplicación en Supabase; las operaciones de asignación múltiple dependen de que la clave primaria compuesta esté activa.

## Próximas acciones

1. Migrar la administración existente de grupos hacia administración de Leaders reutilizando las rutas `/admin/groups` y `/api/admin/groups`.
2. Reutilizar los componentes `GroupCreationForm` y `GroupManagement` sin crear nuevas pantallas ni rutas.
3. Cambiar el significado funcional y las etiquetas de la interfaz desde `student_group` hacia `leader`.
4. Actualizar validaciones, tipos TypeScript y mensajes operativos de los componentes y APIs existentes.
5. Mantener la estructura de proyectos y las políticas RLS existentes; no activar desarrollos metodológicos hasta completar la revisión oficial.
6. Aplicar la migración N:N en Supabase y probar asignación, detalle y eliminación de proyectos en Leader → Usuarios.
7. Completar la revisión de normativa y estándares de estimación y documentar la definición oficial del flujo geoestadístico, sin anticipar una metodología sustituta.

## Historial de sesiones

### Sesión 001 — Inicio del proyecto SIM-KRIG

- **Fecha:** 31-10-2026.
- **Objetivo trabajado:** Definir el propósito general, alcance inicial y estructura metodológica principal de la plataforma.
- **Decisiones tomadas — Confirmadas en la bitácora de origen:** Plataforma web de simulación y evaluación de recursos minerales; público diverso; arquitectura objetivo con frontend, backend, persistencia, usuarios, proyectos, trazabilidad y exportación; metodología inicial de polígonos de influencia; diseño modular; prioridad del Módulo 1.
- **Implementaciones realizadas:** Ninguna implementación de software registrada. Se definió conceptualmente el alcance inicial y se identificaron funcionalidades candidatas para el Módulo 1.
- **Validaciones efectuadas:** La bitácora de origen registra el resultado como “Aprobado”. No se documentan pruebas de software.
- **Pendientes identificados:** Método principal de generación, criterios de aceptación, tratamiento de sondajes aislados, parámetros espaciales, flujo de usuario, formatos de carga, campos mínimos, estructura de proyectos y reglas de validación.
- **Próxima acción registrada:** Diseñar funcionalmente el Módulo 1 y definir su flujo, métodos disponibles y criterios técnicos de validación.
- **Fuente preservada:** `docs/Nuevo Documento de texto.txt` y `docs/Nuevo Documento de Microsoft Word.docx`, documentos presentes en el espacio de trabajo revisado.

### Sesión 002 — Creación del registro único de memoria del proyecto

- **Fecha:** 31-10-2026.
- **Objetivo trabajado:** Crear `SIMKRIG_PROJECT_MEMORY.md` como registro incremental de contexto, decisiones, implementaciones validadas, pendientes y estado.
- **Decisiones tomadas:** Mantener la estructura normalizada solicitada; conservar la sesión 001 como antecedente; distinguir hechos confirmados, información no verificada y pendientes; no atribuir validación funcional sin evidencia.
- **Implementaciones realizadas:** Creado este archivo como registro estructurado y normalizada la información conceptual disponible.
- **Validaciones efectuadas:** Se revisó la documentación disponible y se confirmó que no había implementación funcional encontrada en la revisión inicial.
- **Pendientes identificados:** Completar el diseño del Módulo 1 y verificar tecnologías contra el código cuando estuviera disponible.

### Sesión 003 — Infraestructura MVP y primer despliegue web

- **Fecha:** 31-10-2026.
- **Objetivo trabajado:** Implementar infraestructura mínima operativa, repositorio, Vercel, Supabase y primer despliegue web público.
- **Decisiones tomadas:** Adoptar GitHub → Vercel → Next.js → Supabase → PostgreSQL; usar una instancia Supabase independiente en Brasil; migrar el repositorio a `albertopintom-cmyk/SIM-KRIG` para resolver permisos; publicar desde etapas tempranas con un proceso incremental.
- **Implementaciones realizadas:** Aplicación Next.js con TypeScript, Tailwind, ESLint y App Router dentro de `simkrig-web`; despliegue operativo; URL pública `sim-krig.vercel.app`; variables públicas de Supabase configuradas; aplicación basada en un cliente Supabase único.
- **Validaciones efectuadas:** Proyecto Supabase, PostgreSQL, Vercel y pipeline GitHub → Vercel confirmados operativos. Se resolvió una diferencia en la URL de Supabase y la incompatibilidad de despliegue relacionada con Cache Components de Next.js.
- **Pendientes identificados:** Reemplazar la plantilla de Next.js, diseñar la Home oficial y luego avanzar desde la Home hacia módulos funcionales.
- **Siguiente acción registrada:** Diseñar e implementar la Home oficial de SIM-KRIG versión 0.1.
- **Fuente:** `docs/SIMKRIG_LOG.docx`, bitácora 003.

### Sesión 004 — Importación Excel y gestión espacial de sondajes

- **Fecha:** No indicada en la bitácora disponible.
- **Objetivo trabajado:** Avanzar en el módulo inicial de polígonos mediante gestión de sondajes e importación masiva desde Excel.
- **Decisiones tomadas:** Incorporar `Drillhole` como entidad independiente; mantener datos en React State hasta validar el flujo; usar SheetJS para importación en cliente; mantener Voronoi/Thiessen, Convex Hull y Alpha Shape como funcionalidades futuras.
- **Implementaciones realizadas:** Creación manual y importación de sondajes, visualización SVG, arrastre y eliminación, asociación SND ↔ polígono, vista previa y validación de columnas, y Auto-Fit Extents.
- **Validaciones efectuadas:** Alta y movimiento de sondajes, eliminación, asociación, importación Excel y validación de columnas; `npm run lint` y `npx tsc --noEmit`; corrección de encuadre para coordenadas UTM reales.
- **Pendientes identificados:** Triangulación automática desde sondajes, persistencia de datos y métodos de delimitación de áreas.
- **Siguiente acción registrada:** Implementar generación de triangulación y trazabilidad de sondajes asociados.
- **Fuente:** `docs/SIMKRIG_LOG.docx`, bitácora 004.

### Sesión 005 — Rearquitectura por proyectos e integración Supabase

- **Fecha:** 07-11-2026.
- **Objetivo trabajado:** Reestructurar SIM-KRIG desde navegación metodológica hacia navegación centrada en proyectos.
- **Decisiones tomadas:** Proyecto como entidad principal; ningún cálculo fuera de un proyecto; reemplazo de polígonos como módulo inicial visible por Datos; flujo Proyecto → Datos → Tablas → Visualización → Geoestadística → Recursos → Reportes.
- **Implementaciones realizadas:** Tabla `projects`, tabla `project_files`, página Home dinámica, navegación `/project/[id]`, módulo Datos, listado de archivos, carga Excel en la interfaz y navegación Proyecto → Datos.
- **Validaciones efectuadas:** Persistencia real de proyectos en Supabase, inserción y consulta del proyecto piloto, visualización desde Next.js y despliegue compatible con Next.js 16 y Vercel.
- **Pendientes identificados:** Carga real y registro persistente de Excel, lectura de contenido, validación de columnas, tabla resumen y módulos posteriores.
- **Siguiente acción registrada:** Implementar carga Excel → registro de archivo → vista previa → tabla resumen.
- **Fuente:** `docs/SIMKRIG_LOG.docx`, bitácora 005.

### Sesión 006 — Persistencia de bloques y variables

- **Fecha:** 08-11-2026.
- **Objetivo trabajado:** Implementar generación automática de bloques, visualización temática y persistencia de bloques y variables.
- **Decisiones tomadas:** Separar conceptualmente Datos, Visualización, Bloques y Recursos; usar `estimation_blocks` y `block_variables`; adoptar bloques rectangulares definidos por cuatro sondajes y promedios simples docentes; emplear ponderación por área, volumen y tonelaje para indicadores globales.
- **Implementaciones realizadas:** `generateBlocks.ts`, `BlockMap.tsx`, `BlockGeneration.tsx`, variables derivadas Volumen/Tonelaje/Metal Fino y tablas RPC de persistencia.
- **Validaciones efectuadas:** 25 sondajes sintéticos produjeron 16 bloques válidos; cálculos básicos y derivados aprobados sin valores negativos; build, TypeScript y lint completados; existencia manual de tablas y RPC confirmada.
- **Pendientes identificados:** Validar guardado desde interfaz, persistencia real y recarga de los 16 bloques, ley de corte y curvas tonelaje-ley.
- **Siguiente acción registrada:** Completar Generar → Guardar → Persistir Variables → Recargar → Visualizar bloques persistidos.
- **Fuente:** `docs/SIMKRIG_LOG.docx`, bitácora 006.

### Sesión 007 — Autenticación y administración inicial

- **Fecha:** 08-11-2026.
- **Objetivo trabajado:** Implementar autenticación, administración de grupos y separación entre proyectos docentes y proyectos de estudiantes.
- **Decisiones tomadas:** Modelo histórico `1 usuario = 1 grupo = 1 proyecto`; roles históricos `admin` y `student_group`; administrador con múltiples proyectos propios; grupo aislado en su proyecto.
- **Implementaciones realizadas:** Supabase Auth SSR, cookies, login, logout, `user_profiles`, `getCurrentProfile()` memoizado, rutas administrativas de grupos/proyectos/avance y tablas `project_members` y `cutoff_runs`.
- **Validaciones efectuadas:** Login administrativo, carga de perfil, navegación básica y actualización de `auth.users.last_sign_in_at`.
- **Pendientes identificados:** Validar completamente Grupos, Proyectos y Avance; configurar `SUPABASE_SERVICE_ROLE_KEY`; crear el primer grupo real y probar aislamiento.
- **Siguiente acción registrada:** Crear un grupo real y validar Admin → Crear grupo → Proyecto → Login → Acceso exclusivo.
- **Decisión reemplazada:** El modelo `admin/student_group` quedó sustituido por `admin/leader/user` en la bitácora 009.
- **Fuente:** `docs/SIMKRIG_LOG.docx`, bitácora 007.

### Sesión 008 — Validación de roles y navegación por proyectos

- **Fecha:** 09-11-2026.
- **Objetivo trabajado:** Transicionar desde la Home mínima hacia navegación por roles y validar la administración de proyectos y grupos.
- **Decisiones tomadas:** Admin redirige a `/admin/projects`; `student_group` busca su proyecto mediante `project_members`; el Home mínimo dejó de ser el flujo objetivo.
- **Implementaciones realizadas:** Vista `/admin/projects/[id]`, redirección automática por rol, flujo de creación grupo → proyecto → membresía e indicadores visuales de asignación.
- **Validaciones efectuadas:** Login administrativo, carga de perfil y existencia física de una membresía para `661_PRO_01`; detalle administrativo compilado y validado estáticamente.
- **Pendientes identificados:** Confirmar acceso real de estudiantes, configurar `SUPABASE_SERVICE_ROLE_KEY`, validar Avance y eliminar diagnósticos temporales.
- **Limitación observada:** No se pudo demostrar en producción por qué algunos accesos mostraban que no existía proyecto asignado.
- **Siguiente acción registrada:** Validar Login estudiante → `project_members` → `project_id` → `/project/[id]`.
- **Decisión reemplazada:** El flujo histórico de `student_group` fue reemplazado por el modelo `leader/user` en la bitácora 009.
- **Fuente:** `docs/SIMKRIG_LOG.docx`, bitácora 008.

### Sesión 009 — Rearquitectura de roles y endurecimiento RLS

- **Fecha:** 06-12-2026.
- **Objetivo trabajado:** Redefinir usuarios y permisos y eliminar la arquitectura heredada basada en `student_group`.
- **Decisiones tomadas:** Adoptar oficialmente `admin`, `leader`, `user`; jerarquía Admin → Leader → User; trazabilidad de usuarios mediante `created_by`; propiedad de proyectos mediante `owner_id`; reutilización futura de la administración actual de grupos para Leaders.
- **Implementaciones realizadas:** Limpieza de datos de prueba, incorporación de `created_by`, restricción de roles nueva, función `simkrig_role()`, RLS en `user_profiles`, `projects` y `project_members`, políticas administrativas/leader/user y corrección de `can_access_project()`.
- **Validaciones efectuadas:** Inventario de tablas, columnas, restricciones, proyectos y usuarios; relación `user_profiles.id` → `auth.users.id`; existencia de `owner_id`; base limpia con único usuario administrador; auditoría y eliminación de políticas públicas heredadas.
- **Pendientes identificados:** Migrar la interfaz desde `student_group` a `leader`, actualizar componentes/APIs/migraciones históricas e implementar formalmente Administración de Usuarios.
- **Siguiente acción registrada:** Refactorizar la administración existente mediante `/admin/groups`, `/api/admin/groups`, `GroupCreationForm` y `GroupManagement`, sin crear nuevas pantallas ni rutas.
- **Fuente:** `docs/SIMKRIG_LOG.docx`, bitácora 009.

### Sesión 010 — Asignaciones múltiples en Leader → Usuarios

- **Fecha:** 08-12-2026.
- **Objetivo trabajado:** Adaptar la vista y las operaciones de asignación de proyectos de Leader → Usuarios al modelo N Usuarios ↔ N Proyectos.
- **Decisiones tomadas:** La columna debe representar una lista de membresías, no un proyecto actual único; el selector se usa solo para agregar y no se precarga con una asignación existente; quitar afecta únicamente al proyecto elegido.
- **Implementaciones realizadas:** `app/leader/users/page.tsx` consulta `project_members` con la relación `projects(name)` y agrupa todas las membresías por usuario; calcula `assignedProjectCount`. `LeaderUserManager.tsx` muestra el total singular/plural y una lista desplegable de nombres, permite agregar múltiples proyectos y quitarlos individualmente. La API agrega idempotentemente por `(user_id, project_id)` y elimina por ambos campos. Se añadió una migración que sustituye las restricciones únicas de cada columna por una clave primaria compuesta.
- **Validaciones efectuadas:** ESLint dirigido a los tres archivos modificados y `tsc --noEmit` completaron correctamente. La búsqueda en la vista, componente y API Leader no encontró `currentProject`, `project_members[0]`, `Actual:` ni llamadas a `single()`/`maybeSingle()` sobre `project_members`. No se aplicó ni se probó la migración contra Supabase.
- **Pendientes identificados:** Aplicar y validar la migración en Supabase; probar con datos reales al menos dos proyectos por usuario; completar el soporte N:N restante en Admin → Usuarios y `/my-projects`.

### Sesión 011 — Guards defensivos en Leader → Usuarios

- **Fecha:** 08-12-2026.
- **Objetivo trabajado:** Investigar el fallo de renderización React #441 reportado en `/leader/users` después del cambio a membresías múltiples.
- **Decisiones tomadas:** Validar arrays, conteos y nombres de proyecto antes de usarlos/renderizarlos; no atribuir un valor runtime específico sin stack trace o payload de producción.
- **Implementaciones realizadas:** La página calcula el conteo solo si la colección es un array y proporciona `[]` como fallback. El componente valida `assignedProjectCount`, protege el mapeo de membresías y renderiza nombres solo si son strings; valida también el nombre de las opciones de proyecto.
- **Validaciones efectuadas:** ESLint dirigido y `tsc --noEmit` completaron correctamente. La revisión de los dos archivos no encontró `{project}` ni `{membership.projects}` como hijos directos. El error reportado no se reprodujo localmente y no se proporcionó payload/stack trace.
- **Pendientes identificados:** Si el error persiste tras desplegar los guards, capturar el stack trace y los valores reales serializados de `assignedProjectCount`, `assignedProjects` y `project.name` para identificar la causa exacta.

### Sesión 012 — Suspensión del módulo Polígonos de Influencia

- **Fecha:** 08-12-2026.
- **Objetivo trabajado:** Retirar Polígonos de Influencia de la planificación activa y deshabilitar todos sus accesos visibles o funcionales, preservando trazabilidad y código geométrico potencialmente reutilizable.
- **Decisiones tomadas:** Estado **SUSPENDIDO**. Motivo: metodología en revisión. Se eliminará de la planificación activa hasta completar la revisión de normativa, estándares de estimación y definición oficial del flujo geoestadístico. No se selecciona una metodología de reemplazo; menciones de sesiones anteriores permanecen como antecedentes históricos.
- **Implementaciones realizadas:** Eliminada la etapa y enlace del flujo de proyecto y los dos accesos administrativos; deshabilitada `/modules/polygons` con respuesta 404; preservada la implementación de la interfaz bajo `components/polygons/InfluencePolygonWorkspace.tsx` y mantenidas las utilidades geométricas y tipos con comentarios que aclaran su estado.
- **Validaciones efectuadas:** ESLint focalizado en los archivos de código modificados y `tsc --noEmit` completaron correctamente. En el checkout principal, el build compiló y generó las páginas, pero terminó con `SecurityFatalError` por Next.js 16.4.3. Tras autorización del usuario, se creó un worktree separado y se actualizó Next.js y `eslint-config-next` a 16.5.1; `npm ci`, `npx tsc --noEmit` y `npm run build` completaron correctamente allí. `npm audit --omit=dev` reportó 0 vulnerabilidades de producción. El lint global continúa reportando 23 errores y 2 advertencias en tres archivos administrativos no modificados. La búsqueda final no encontró enlaces activos a `/modules/polygons`; el único uso del workspace quedó sin importar por rutas activas.
- **Pendientes identificados:** Integrar o usar el commit `9f16d4f` de `copilot/next-security-upgrade-20261208` para retirar el bloqueo del build del checkout principal; completar la revisión normativa y de estándares antes de definir oficialmente la metodología; verificar la respuesta 404 en el despliegue.

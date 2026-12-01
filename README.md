# Encuesta de Ambiente Escolar 2026

Tres encuestas (Pre-escolar, Primaria y Bachillerato) hechas en **Astro + MySQL**, con caritas animadas, preguntas de seguimiento que aparecen según la respuesta y un **panel** con estadísticas, alertas y login con Google para el administrador y el equipo de Psicología.

## Qué incluye

**Para los estudiantes** (`/`)
- Una pregunta por pantalla, con barra de progreso y la identidad visual del colegio.
- **Pre-escolar**: caritas animadas (verde, amarilla, roja). **Primaria**: estrellas animadas (1 a 4). **Bachillerato (5 a 11)**: opciones solo con texto, sin iconos.
- Botón **Escuchar** que lee la pregunta en voz alta (Pre-escolar y Primaria).
- Preguntas de seguimiento según el Word (ej. 2.1 y 2.2 solo si responde "Poco cierto" o "Nada cierto").
- Ninguna pregunta se puede dejar en blanco (se valida en el navegador y en el servidor).
- Al terminar: pantalla de agradecimiento y botón "Nueva encuesta (otro estudiante)" para tabletas compartidas.

**Panel** (`/admin`), login con Google
- **Resumen**: totales, alertas pendientes y abrir/cerrar cada encuesta.
- **Estadísticas por encuesta**: barras por pregunta, % favorable, gráfico por curso, respuestas por día, mapa de calor pregunta × curso, ranking de *adultos de confianza*, razones para cambiarse de colegio y todas las respuestas abiertas. Filtros por curso y fechas, exportar a Excel (CSV) e imprimir.
- **Alertas**: estudiantes que activaron una pregunta de seguimiento o dijeron no sentirse seguros. Psicología puede escribir notas y marcarlas como revisadas.
- **Usuarios y accesos** (solo administrador): agregar correos con rol *Psicología* o *Administrador*.

| Permiso | Administrador | Psicología |
|---|:-:|:-:|
| Ver estadísticas, respuestas y alertas | ✓ | ✓ |
| Notas de seguimiento / marcar revisado | ✓ | ✓ |
| Exportar CSV | ✓ | ✓ |
| Abrir / cerrar encuestas | ✓ | |
| Gestionar usuarios | ✓ | |
| Eliminar respuestas | ✓ | |

## Instalación (Windows + XAMPP)

Requisitos: **XAMPP** (con MySQL encendido) y **Node.js 22.23 o más reciente** (descárgalo en nodejs.org, versión LTS).

1. Abre una terminal en esta carpeta (`C:\xampp\htdocs\encuesta escolar 2026`).
2. Instala dependencias:
   ```
   npm install
   ```
3. Copia `.env.example` a `.env` y complétalo (base de datos, Google, tu correo en `ADMIN_EMAILS`).
4. Crea la base de datos (o importa `sql/schema.sql` desde phpMyAdmin):
   ```
   npm run db:init
   ```
5. Arranca en modo desarrollo:
   ```
   npm run dev
   ```
   Abre http://localhost:4321

> Astro funciona con su propio servidor de Node (puerto 4321), no con el Apache de XAMPP. De XAMPP solo se usa MySQL.

### Producción
```
npm run build
npm start
```
Para dejarlo siempre encendido en el servidor del colegio puedes usar `pm2` (`npm i -g pm2` y `pm2 start dist/server/entry.mjs --name encuesta`). Si lo publicas con un dominio, pon el sitio detrás de HTTPS y actualiza `SITE_URL`.

## Configurar el login con Google

1. Entra a https://console.cloud.google.com/ → crea un proyecto (ej. "Encuesta Ambiente Escolar").
2. **APIs y servicios → Pantalla de consentimiento de OAuth**: tipo *Interno* si el colegio usa Google Workspace (solo cuentas del colegio), o *Externo*.
3. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**.
4. En **URI de redireccionamiento autorizados** agrega exactamente:
   - `http://localhost:4321/auth/callback` (pruebas)
   - `https://TU-DOMINIO/auth/callback` (producción)
5. Copia el *ID de cliente* y el *Secreto* en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` del `.env` y reinicia.

Hay dos formas de dar acceso:

- **En el `.env`** (recomendado para el equipo fijo): `ADMIN_EMAILS` para administradores y `PSICOLOGIA_EMAILS` para el equipo de Psicología, separados por comas. Se aplican sin reiniciar.
- **Desde el panel**, en *Usuarios y accesos* → *Agregar persona*.

En *Usuarios y accesos* aparecen todas las personas con acceso. Las que vienen del `.env` llevan la marca **.env**, y quienes aún no han entrado nunca aparecen como **Pendiente**.

El primer ingreso lo hace el correo que pusiste en `ADMIN_EMAILS`. Luego, desde **Usuarios y accesos**, agregas a las personas de Psicología; ellas entran con "Ingresar con Google". Una cuenta que no esté en la lista no puede entrar.

## Colores institucionales y logo

Ya están aplicados los de **The Victoria School** (tomados de thevictoriaschool.edu.co): azul marino `#233E6C`, azul `#1461B9`, rojo `#CB211A`, dorado `#E2C669` y crema `#F5EBCB`, con las tipografías del sitio (Quicksand y Open Sans). Todo está en **`src/lib/brand.ts`**.

El logo se carga desde la web del colegio. Para no depender de ese enlace, descarga el logo, guárdalo como `public/logo.png` y en `brand.ts` cambia `logo` por `'/logo.png'`. Los gráficos del panel también usan la paleta del colegio (azul marino = favorable, rojo = zona de atención). Solo las caritas de Pre-escolar conservan verde, amarillo y rojo, como en el documento original.

## Cambiar preguntas, cursos u opciones

Todo está en `src/lib/surveys.ts`. Cada pregunta tiene:
- `followUps.when`: con qué respuestas aparecen las preguntas de seguimiento (4 = la opción más alta).
- `negative: true`: preguntas donde estar "de acuerdo" es negativo (ej. "Estoy pensando cambiarme de colegio"); invierte el cálculo del % favorable.
- `icons` (de cada encuesta): `'faces'`, `'stars'` o `'none'`.
- `alertOn`: respuestas que generan alerta aunque no haya seguimiento (ej. "Me siento seguro" en lo más bajo).

## Estructura

```
src/lib/surveys.ts      Definición de las 3 encuestas
src/lib/faces.ts        Caritas SVG
src/scripts/survey.ts   Lógica de la encuesta en el navegador
src/pages/encuesta/     Páginas de las encuestas
src/pages/admin/        Panel (resumen, estadísticas, alertas, usuarios)
src/pages/api/          Guardar respuestas y acciones del panel
src/pages/auth/         Login con Google
src/middleware.ts       Protección del panel por rol
sql/schema.sql          Tablas MySQL
```

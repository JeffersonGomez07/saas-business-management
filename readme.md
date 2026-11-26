# JGManager · Sistema de gestión empresarial SaaS

[![CI](https://github.com/JeffersonGomez07/saas-business-management/actions/workflows/ci.yml/badge.svg)](https://github.com/JeffersonGomez07/saas-business-management/actions/workflows/ci.yml)

Aplicación web **multiempresa** para gestionar ventas, inventario, clientes y reportes, con un asistente de IA que responde preguntas sobre los datos del negocio. Full-stack con React, TypeScript, Express y SQL Server.

> 🔗 **Demo en vivo:** _próximamente_

![Dashboard](docs/screenshots/dashboard.png)

<table>
  <tr>
    <td><img src="docs/screenshots/ventas.png" alt="Ventas"></td>
    <td><img src="docs/screenshots/inventario.png" alt="Inventario"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/reportes.png" alt="Reportes"></td>
    <td><img src="docs/screenshots/ai.png" alt="Asistente de IA"></td>
  </tr>
</table>

---

## Funcionalidades

- **Autenticación y multiempresa:** registro, login con JWT, rutas protegidas. Cada empresa ve únicamente sus datos.
- **Invitaciones:** los propietarios y administradores invitan a nuevos miembros con un código de un solo uso, ligado a un correo y con vencimiento de 7 días.
- **Ventas:** registro de ventas con varios productos, descuento de stock atómico y validación de existencias, historial y filtros.
- **Inventario:** CRUD de productos, categorías, proveedores, alertas de stock mínimo y baja lógica.
- **Clientes:** alta y listado de clientes por empresa.
- **Dashboard:** métricas, ventas mensuales, ventas por categoría, distribución de productos y ventas recientes con gráficos interactivos.
- **Reportes:** análisis financiero, ventas por categoría, productos más vendidos, filtro por rango de fechas y exportación a **PDF**.
- **JGManager AI:** asistente conversacional (Google Gemini) que responde usando solo los datos de la empresa autenticada.
- **Notificaciones y perfil:** centro de notificaciones, foto de perfil, cambio de contraseña, preferencias y apariencia.

---

## Stack tecnológico

| Capa | Tecnologías |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router 7, Tailwind CSS 4, Radix UI, Recharts, Axios, Sonner |
| Backend | Node.js, Express 5, mssql, JWT, bcrypt, Multer, PDFKit, Helmet, express-rate-limit |
| Base de datos | Microsoft SQL Server |
| IA | Google Gemini (modelo configurable) |
| Calidad | Node test runner, GitHub Actions (CI), ESLint, TypeScript estricto |
| Infraestructura | Docker Compose |

---

## Arquitectura

```mermaid
flowchart LR
    U[Navegador] --> F["Frontend<br/>React + Vite"]
    F -->|"REST + JWT"| B["Backend<br/>Express 5"]
    B --> D[("SQL Server")]
    B -->|"datos de la empresa"| G["API de Gemini"]
```

El backend sigue una arquitectura por capas: **rutas → controladores → servicios → base de datos**, con validadores y middlewares separados.

```text
Backend/src
├── routes/        Definición de endpoints
├── controllers/   Manejo de HTTP (request/response)
├── services/      Lógica de negocio y acceso a datos
├── validators/    Validación de entradas
├── middlewares/   Autenticación JWT y manejo de errores
├── config/        Conexión a BD y subida de archivos
└── utils/         Utilidades (códigos de venta, errores, formato)
```

---

## Modelo de datos

```mermaid
erDiagram
    companies ||--o{ users : "tiene"
    companies ||--o{ CompanyInvitations : "emite"
    companies ||--o{ Categorias : "define"
    companies ||--o{ Proveedores : "registra"
    companies ||--o{ Clientes : "atiende"
    companies ||--o{ Productos : "vende"
    companies ||--o{ Ventas : "realiza"
    users ||--o| user_preferences : "configura"
    users ||--o{ Notificaciones : "recibe"
    Categorias ||--o{ Productos : "clasifica"
    Proveedores ||--o{ Productos : "abastece"
    Clientes ||--o{ Ventas : "compra"
    Ventas ||--|{ DetalleVenta : "contiene"
    Productos ||--o{ DetalleVenta : "se vende en"
```

---

## Decisiones técnicas

**Multiempresa con aislamiento garantizado en la base de datos.** Todas las tablas de negocio llevan `company_id`, y las relaciones usan **claves foráneas compuestas** `(company_id, id)`. Así, la propia base de datos impide que un producto, cliente o venta se relacione con datos de otra empresa, aunque haya un error en el código.

**La identidad nunca viene del cliente.** El `companyId` y el `userId` se leen del JWT verificado, no del cuerpo ni de la URL. Todas las consultas son parametrizadas y filtran por empresa. El endpoint de IA rechaza cualquier campo que no sea `message`.

**Invitaciones seguras.** El código se guarda como hash SHA-256, está ligado a un correo, vence a los 7 días y se consume una sola vez dentro de una transacción con `UPDLOCK`, lo que evita que dos registros simultáneos reutilicen el mismo código.

**Ventas consistentes.** El registro de una venta es una única transacción: genera el código con bloqueo (sin duplicados bajo concurrencia), descuenta el stock con un `UPDATE ... WHERE Stock >= cantidad` atómico y hace rollback completo si falta existencia. Cada detalle guarda el **costo unitario del momento de la venta**, de modo que los reportes de ganancia no cambian si después se modifica el costo del producto.

**Asistente de IA acotado.** Antes de consultar al modelo, el backend arma un resumen de la empresa autenticada con consultas parametrizadas y límite de tiempo. El prompt de sistema obliga a responder solo con esos datos, a no inventar cifras, a separar hechos de recomendaciones y a distinguir ganancia bruta de neta. El servicio usa inyección de dependencias, por lo que se prueba sin llamar a la API real. El endpoint tiene límite de peticiones para controlar costos.

**Seguridad básica.** Contraseñas con bcrypt, mensajes de login genéricos, Helmet, CORS restringido por variable de entorno, límite de intentos en autenticación, subida de imágenes con validación de tipo y tamaño, y un manejador de errores global que no expone detalles internos.

---

## Inicio rápido

### Opción A: Docker

Requiere [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/JeffersonGomez07/saas-business-management.git
cd saas-business-management
cp .env.example .env        # en Windows: copy .env.example .env
```

Edita `.env` (contraseña de SQL Server y un `JWT_SECRET` de al menos 32 caracteres) y ejecuta:

```bash
docker compose up --build
docker compose exec backend npm run seed:demo
```

Abre **http://localhost:5173**.

### Opción B: instalación local

Requisitos: Node.js 22+ y SQL Server (Express o Developer).

1. Crea la base de datos ejecutando `Script/schema.sql` en SSMS o Azure Data Studio. Incluye datos de demostración.
2. Configura el backend:

   ```bash
   cd Backend
   cp .env.example .env      # en Windows: copy .env.example .env
   ```

   Completa las variables en `Backend/.env` (ver tabla abajo).
3. Instala dependencias desde la raíz:

   ```bash
   npm install
   npm --prefix Backend install
   npm --prefix Frontend install
   ```
4. Crea el usuario demo:

   ```bash
   npm --prefix Backend run seed:demo
   ```
5. Inicia ambos servidores:

   ```bash
   npm run dev
   ```

Frontend en **http://localhost:5173** y API en **http://localhost:4000**.

### Usuario de demostración

| Correo | Contraseña | Empresa |
|---|---|---|
| `demo@jgmanager.test` | `Demo12345!` | Comercial Gómez |

---

## Variables de entorno

**Backend (`Backend/.env`)**

| Variable | Descripción |
|---|---|
| `PORT` | Puerto de la API (por defecto 4000) |
| `DB_SERVER`, `DB_PORT`, `DB_DATABASE` | Conexión a SQL Server |
| `DB_USER`, `DB_PASSWORD` | Credenciales de SQL Server |
| `JWT_SECRET` | Secreto aleatorio de al menos 32 caracteres |
| `CORS_ORIGIN` | Origen(es) permitidos, separados por coma |
| `GEMINI_API_KEY` | _Opcional._ Habilita el asistente de IA |
| `GEMINI_MODEL` | _Opcional._ Modelo de Gemini a utilizar |
| `AI_PROVIDER_TIMEOUT_MS`, `AI_DATABASE_TIMEOUT_MS` | _Opcionales._ Tiempos límite del asistente |

**Frontend (`Frontend/.env`)**

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL del backend (por defecto `http://localhost:4000`) |

---

## Pruebas e integración continua

```bash
cd Backend
npm test
```

Incluye pruebas del asistente de IA, del middleware de autenticación, de la validación de ventas y de la generación de códigos. Además hay una **prueba de integración multiempresa** que verifica registro, invitaciones, clientes, inventario, ventas, reportes y aislamiento entre empresas. Se omite por defecto; para ejecutarla, crea una base `SaaS_Test` con `Script/schema.sql` y corre:

```bash
RUN_SQL_INTEGRATION_TESTS=1 DB_DATABASE=SaaS_Test npm test
```

(En PowerShell: `$env:RUN_SQL_INTEGRATION_TESTS="1"; $env:DB_DATABASE="SaaS_Test"; npm test`.)

GitHub Actions ejecuta pruebas del backend y compilación del frontend en cada push y pull request.

---

## API

Todas las rutas, excepto las de autenticación, requieren `Authorization: Bearer <token>`.

| Módulo | Endpoints principales |
|---|---|
| Autenticación | `POST /api/auth/register`, `POST /api/auth/login` |
| Dashboard | `GET /api/dashboard/resumen`, `/ventas-mensuales`, `/ventas-categorias`, `/distribucion-productos`, `/ventas-recientes` |
| Ventas | `GET /api/ventas`, `GET /api/listado-ventas`, `POST /api/ventas` |
| Inventario | `GET /api/inventario`, `GET /api/listado-productos`, `POST /api/productos`, `PUT/DELETE /api/productos/:id` |
| Clientes | `GET /api/clientes/listado`, `POST /api/clientes/crear` |
| Reportes | `GET /api/reportes/reportes`, `/analisis-financiero`, `/ventas-por-categoria`, `/top-productos`, `/pdf` |
| IA | `POST /api/ai/chat` |
| Perfil | `GET/PUT /api/profile/me`, `/me/photo`, `/me/password`, `/me/preferences` |
| Notificaciones | `GET /api/notificaciones/:userId`, `PATCH /:id/read`, `DELETE /:id` |
| Invitaciones | `POST /api/companies/invitations` |

---

## Limitaciones conocidas y próximos pasos

- Recuperación de contraseña: la pantalla existe, pero el envío de correo aún no está implementado.
- El token JWT dura 1 hora y se guarda en `localStorage`, sin refresh token.
- Los roles (propietario, administrador, miembro) hoy controlan las invitaciones; falta aplicarlos al resto de módulos.
- Listados sin paginación.
- Documentación de la API con Swagger/OpenAPI.
- Pruebas automatizadas del frontend.
- Exportación a Excel y notificaciones por correo.

---

## Autor

**Jefferson Gómez** · Desarrollador de software

[GitHub](https://github.com/JeffersonGomez07)
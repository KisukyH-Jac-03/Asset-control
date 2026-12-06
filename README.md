# AssetControl Industrial

**Control inteligente de activos para la construcción.**

AssetControl es una aplicación web de gestión de activos físicos, herramientas, materiales, consumibles y préstamos, desarrollada bajo una arquitectura SaaS multitenant.

## Información académica

- Institución: Institución Universitaria Antonio José Camacho.
- Asignatura: Bases de Datos II.
- Programa: Ingeniería de Sistemas.
- Docente: Jose Fredy Caicedo Tenorio.
- Integrantes:
  - Anny Sharlot Herrera.
  - Jacob Alejandro Calero Gomez.
- Versión: 1.0.0.
- Año: 2026.

## Objetivo

Desarrollar un sistema centralizado que permita administrar los recursos físicos de múltiples organizaciones, garantizando la integridad, seguridad, disponibilidad y trazabilidad de la información.

## Funcionalidades

- Registro e inicio de sesión de usuarios.
- Administración de múltiples organizaciones.
- Dashboard de indicadores.
- Gestión de categorías y ubicaciones.
- Administración de activos y consumibles.
- Registro de préstamos y devoluciones.
- Control de entradas, salidas y ajustes de stock.
- Auditoría automática de operaciones.
- Administración de usuarios y permisos.
- Configuración empresarial.

## Tecnologías utilizadas

| Componente | Tecnología |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express |
| Base de datos | PostgreSQL |
| Autenticación | JSON Web Token |
| Contraseñas | bcrypt |
| Comunicación | API REST |
| Control de versiones | Git y GitHub |

## Arquitectura

El sistema utiliza una arquitectura de tres capas:

1. Presentación: interfaz web desarrollada en React.
2. Lógica de negocio: API REST desarrollada en Express.
3. Persistencia: PostgreSQL como motor de base de datos relacional.

La arquitectura multitenant utiliza una base de datos y un esquema compartidos, identificando los registros operativos mediante el atributo organizacion_id.

## Modelo de datos

El modelo relacional está compuesto por nueve tablas:

- organizaciones
- usuarios
- membresias_organizacion
- categorias
- ubicaciones
- items
- prestamos
- movimientos_stock
- auditoria_logs

## Seguridad e integridad

El sistema incorpora:

- Restricciones PRIMARY KEY, FOREIGN KEY, UNIQUE y CHECK.
- Claves foráneas compuestas para garantizar integridad multitenant.
- Row Level Security en las tablas operativas y de auditoría.
- Control de acceso basado en roles.
- Consultas SQL parametrizadas.
- Contraseñas almacenadas mediante hashes bcrypt.
- Autenticación mediante JWT.
- Transacciones ACID.
- Bloqueo de filas mediante SELECT FOR UPDATE.
- Triggers de auditoría implementados en PL/pgSQL.
- Almacenamiento de datos anteriores y posteriores mediante JSONB.
- Restricción de escritura directa sobre los registros de auditoría.

## Roles del sistema

| Rol | Responsabilidad |
|---|---|
| Owner | Administración de la organización |
| Admin | Gestión administrativa y operativa |
| Operador | Gestión de inventario, préstamos y movimientos |
| Lector | Consulta de información operativa |

## Requisitos de instalación

- Node.js 24 o versión compatible con las dependencias.
- PostgreSQL.
- npm.
- Git.
- Navegador web moderno.

## Instalación

### 1. Base de datos

Crear una base de datos denominada asset_control en PostgreSQL.

Ejecutar los scripts ubicados en backend/sql en el siguiente orden, utilizando un usuario administrador de PostgreSQL:

1. 01_schema.sql
2. 02_audit.sql
3. 03_roles_privilegios.sql
4. 04_seed.sql
5. 06_integridad_multitenant.sql
6. 07_seguridad_auditoria.sql
7. 08_seguridad_rls.sql
8. 09_rls_tablas_operativas.sql
9. 10_passwords_demo.sql
10. 11_seguridad_movimientos.sql

El archivo 05_pruebas.sql contiene pruebas del modelo original y debe ejecutarse por separado, revisando previamente sus operaciones.

Las credenciales de demostración incluidas en los scripts son exclusivamente para ambientes académicos locales.

### 2. Backend

Desde la raíz del proyecto:

```bash
cd backend
npm ci
```

Crear un archivo .env tomando como referencia .env.example y configurar las credenciales de PostgreSQL y la clave JWT.

Iniciar el servidor:

```bash
node src/index.js
```

La API estará disponible en:

http://localhost:3000

### 3. Frontend

En una segunda terminal, desde la raíz del proyecto:

```bash
cd frontend
npm ci
```

Crear el archivo .env utilizando .env.example como referencia.

Ejecutar:

```bash
npm run dev
```

Abrir:

http://localhost:5173

### 4. Compilación

Para generar la versión compilada del frontend:

```bash
npm run build
```

## API REST

| Método | Endpoint | Funcionalidad |
|---|---|---|
| GET | /api/health | Estado del servidor |
| POST | /api/auth/login | Autenticación |
| POST | /api/auth/register | Registro público |
| GET | /api/auth/me | Validación del token |
| GET, POST, PUT, DELETE | /api/categorias | Gestión de categorías |
| GET, POST, PUT, DELETE | /api/ubicaciones | Gestión de ubicaciones |
| GET, POST, PUT, DELETE | /api/items | Gestión de inventario |
| GET, POST | /api/prestamos | Gestión de préstamos |
| PATCH | /api/prestamos/:id/devolver | Devolución |
| GET, POST | /api/movimientos | Movimientos de stock |
| GET | /api/auditoria | Consulta de auditoría |
| GET, POST | /api/usuarios | Administración de usuarios |
| PATCH | /api/usuarios/membresias/:id | Gestión de permisos |
| GET, POST, PUT | /api/organizaciones | Gestión de organizaciones |

Las operaciones individuales de actualización y eliminación de recursos utilizan su identificador en la ruta cuando corresponde.

## Pruebas realizadas

- Validación de restricciones de integridad.
- Aislamiento de información entre organizaciones.
- Rechazo de accesos no autorizados.
- Control de disponibilidad de inventario.
- Registro de préstamos y devoluciones.
- Validación de entradas, salidas y ajustes.
- Prevención de devoluciones duplicadas.
- Auditoría automática de operaciones.
- Reversión de transacciones mediante ROLLBACK.
- Administración de roles y membresías.
- Protección de registros de auditoría.
- Compilación exitosa del frontend.

## Alcance y trabajo futuro

AssetControl Industrial 1.0.0 corresponde a un MVP académico funcional.

Las futuras versiones podrán incorporar:

- Despliegue en servidores de producción.
- Sincronización en tiempo real.
- Exportación de informes.
- Recuperación de contraseñas.
- Invitaciones por correo electrónico.
- Integración con códigos QR y RFID.
- Pruebas automatizadas de carga y concurrencia.
- Facturación y suscripciones.

---

AssetControl Industrial — Proyecto académico de Bases de Datos II, 2026.
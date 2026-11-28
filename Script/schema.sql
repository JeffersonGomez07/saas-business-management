/*
===============================================================================
 JGMANAGER - INSTALACION COMPLETA DE BASE DE DATOS
 Motor: Microsoft SQL Server
 Base de datos: SaaS

 INSTRUCCIONES:
 1. Ejecutar este archivo en SSMS con una cuenta que pueda crear bases de datos.
 2. Este archivo está diseñado para una INSTALACION NUEVA.
 3. Si ya existe una base llamada SaaS, el script se detendrá sin borrar nada.
 4. Al final hay una sección OPCIONAL para crear el login de la aplicación.
 5. No publicar contraseñas reales en GitHub. Cambiar el marcador de contraseña
    de la sección opcional antes de ejecutarla.

 NOTA:
 - Los usuarios de la aplicación se registran desde JGManager.
 - No se inserta un usuario de demostración porque la contraseña debe almacenarse
   con el hash generado por el backend (por ejemplo, bcrypt).
===============================================================================
*/

USE master;
GO

IF DB_ID(N'SaaS') IS NOT NULL
BEGIN
    THROW 50001, 'La base SaaS ya existe. Este instalador es solo para una instalacion nueva y no eliminara datos.', 1;
END;
GO

CREATE DATABASE SaaS;
GO

USE SaaS;
GO

/*=============================================================================
  1. EMPRESAS
=============================================================================*/
CREATE TABLE dbo.companies (
    id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_companies PRIMARY KEY,
    name NVARCHAR(150) NOT NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_companies_created_at DEFAULT SYSDATETIME(),
    CONSTRAINT UQ_companies_name UNIQUE (name)
);
GO

/*=============================================================================
  2. CATEGORIAS
=============================================================================*/
CREATE TABLE dbo.Categorias (
    id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Categorias PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    company_id INT NOT NULL,
    CONSTRAINT FK_Categorias_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT UQ_Categorias_Company_Id UNIQUE (company_id, id),
    CONSTRAINT UQ_Categorias_Company_Nombre UNIQUE (company_id, nombre)
);
GO

/*=============================================================================
  3. CLIENTES
=============================================================================*/
CREATE TABLE dbo.Clientes (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Clientes PRIMARY KEY,
    Nombre NVARCHAR(100) NOT NULL,
    Correo NVARCHAR(100) NULL,
    Telefono NVARCHAR(20) NULL,
    FechaCreacion DATETIME NOT NULL CONSTRAINT DF_Clientes_FechaCreacion DEFAULT GETDATE(),
    direccion VARCHAR(255) NULL,
    company_id INT NOT NULL,
    CONSTRAINT FK_Clientes_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT UQ_Clientes_Company_Id UNIQUE (company_id, Id)
);
GO

CREATE UNIQUE INDEX UQ_Clientes_Company_Correo
ON dbo.Clientes(company_id, Correo)
WHERE Correo IS NOT NULL;
GO

CREATE UNIQUE INDEX UQ_Clientes_Company_Telefono
ON dbo.Clientes(company_id, Telefono)
WHERE Telefono IS NOT NULL;
GO

/*=============================================================================
  4. PROVEEDORES
=============================================================================*/
CREATE TABLE dbo.Proveedores (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Proveedores PRIMARY KEY,
    Nombre VARCHAR(100) NULL,
    Telefono VARCHAR(30) NULL,
    Correo VARCHAR(100) NULL,
    company_id INT NOT NULL,
    CONSTRAINT FK_Proveedores_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT UQ_Proveedores_Company_Id UNIQUE (company_id, Id)
);
GO

/*=============================================================================
  5. USUARIOS
=============================================================================*/
CREATE TABLE dbo.users (
    id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_users PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    company_name VARCHAR(150) NOT NULL,
    company_id INT NOT NULL,
    company_role VARCHAR(20) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL CONSTRAINT DF_users_created_at DEFAULT GETDATE(),
    telefono VARCHAR(20) NULL,
    direccion VARCHAR(255) NULL,
    fotoPerfil VARCHAR(500) NULL,
    updated_at DATETIME NULL,
    CONSTRAINT FK_Users_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT CK_Users_CompanyRole
        CHECK (company_role IN ('owner', 'admin', 'member')),
    CONSTRAINT UQ_Users_Email UNIQUE (email),
    CONSTRAINT UQ_Users_Company_Id UNIQUE (company_id, id)
);
GO

/*=============================================================================
  6. PRODUCTOS
=============================================================================*/
CREATE TABLE dbo.Productos (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Productos PRIMARY KEY,
    Nombre NVARCHAR(100) NOT NULL,
    Precio DECIMAL(10,2) NOT NULL,
    Stock INT NOT NULL,
    idCategoria INT NULL,
    SKU VARCHAR(50) NULL,
    ProveedorId INT NULL,
    Estado VARCHAR(20) NULL,
    MinStock INT NOT NULL CONSTRAINT DF_Productos_MinStock DEFAULT 5,
    Activo BIT NOT NULL CONSTRAINT DF_Productos_Activo DEFAULT 1,
    FechaCreacion DATETIME2 NOT NULL CONSTRAINT DF_Productos_FechaCreacion DEFAULT SYSDATETIME(),
    FechaActualizacion DATETIME2 NULL,
    costo DECIMAL(10,2) NULL,
    company_id INT NOT NULL,
    CONSTRAINT FK_Productos_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT UQ_Productos_Company_Id UNIQUE (company_id, Id),
    CONSTRAINT FK_Productos_Categorias_Company
        FOREIGN KEY (company_id, idCategoria) REFERENCES dbo.Categorias(company_id, id),
    CONSTRAINT FK_Productos_Proveedores_Company
        FOREIGN KEY (company_id, ProveedorId) REFERENCES dbo.Proveedores(company_id, Id),
    CONSTRAINT CK_Productos_Precio CHECK (Precio >= 0),
    CONSTRAINT CK_Productos_Costo CHECK (costo IS NULL OR costo >= 0),
    CONSTRAINT CK_Productos_Stock CHECK (Stock >= 0)
);
GO

CREATE UNIQUE INDEX UQ_Productos_Company_SKU
ON dbo.Productos(company_id, SKU)
WHERE SKU IS NOT NULL;
GO

/*=============================================================================
  7. INVITACIONES A EMPRESAS
=============================================================================*/
CREATE TABLE dbo.CompanyInvitations (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_CompanyInvitations PRIMARY KEY,
    company_id INT NOT NULL,
    email VARCHAR(150) NOT NULL,
    code_hash VARBINARY(32) NOT NULL,
    invited_by INT NOT NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_CompanyInvitations_created_at DEFAULT SYSDATETIME(),
    expires_at DATETIME2 NOT NULL,
    accepted_at DATETIME2 NULL,
    revoked_at DATETIME2 NULL,
    CONSTRAINT FK_CompanyInvitations_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT FK_CompanyInvitations_InvitedBy
        FOREIGN KEY (company_id, invited_by) REFERENCES dbo.users(company_id, id),
    CONSTRAINT UQ_CompanyInvitations_CodeHash UNIQUE (code_hash)
);
GO

CREATE UNIQUE INDEX UQ_CompanyInvitations_PendingEmail
ON dbo.CompanyInvitations(company_id, email)
WHERE accepted_at IS NULL AND revoked_at IS NULL;
GO

/*=============================================================================
  7.1 RECUPERACION DE CONTRASEÑA
  Solo se guarda el hash del token; el token real se envía por correo.
=============================================================================*/
CREATE TABLE dbo.PasswordResets (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PasswordResets PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash VARBINARY(32) NOT NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_PasswordResets_created_at DEFAULT SYSDATETIME(),
    expires_at DATETIME2 NOT NULL,
    used_at DATETIME2 NULL,
    CONSTRAINT FK_PasswordResets_Users
        FOREIGN KEY (user_id) REFERENCES dbo.users(id),
    CONSTRAINT UQ_PasswordResets_TokenHash UNIQUE (token_hash)
);
GO

CREATE INDEX IX_PasswordResets_User
ON dbo.PasswordResets(user_id, used_at);
GO

/*=============================================================================
  8. PREFERENCIAS DE USUARIO
=============================================================================*/
CREATE TABLE dbo.user_preferences (
    id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_user_preferences PRIMARY KEY,
    user_id INT NOT NULL,
    email_notifications BIT NOT NULL CONSTRAINT DF_user_preferences_email DEFAULT 1,
    push_notifications BIT NOT NULL CONSTRAINT DF_user_preferences_push DEFAULT 1,
    ventas_notifications BIT NOT NULL CONSTRAINT DF_user_preferences_ventas DEFAULT 1,
    inventario_notifications BIT NOT NULL CONSTRAINT DF_user_preferences_inventario DEFAULT 0,
    clientes_notifications BIT NOT NULL CONSTRAINT DF_user_preferences_clientes DEFAULT 1,
    theme VARCHAR(20) NOT NULL CONSTRAINT DF_user_preferences_theme DEFAULT 'light',
    language VARCHAR(50) NOT NULL CONSTRAINT DF_user_preferences_language DEFAULT 'Español',
    date_format VARCHAR(20) NOT NULL CONSTRAINT DF_user_preferences_date_format DEFAULT 'DD/MM/YYYY',
    timezone VARCHAR(100) NOT NULL CONSTRAINT DF_user_preferences_timezone DEFAULT '(GMT-6:00) Costa Rica',
    CONSTRAINT UQ_user_preferences_user UNIQUE (user_id),
    CONSTRAINT FK_UserPreferences_Users
        FOREIGN KEY (user_id) REFERENCES dbo.users(id)
);
GO

/*=============================================================================
  9. VENTAS
=============================================================================*/
CREATE TABLE dbo.Ventas (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Ventas PRIMARY KEY,
    Codigo NVARCHAR(20) NOT NULL,
    Fecha DATETIME NOT NULL CONSTRAINT DF_Ventas_Fecha DEFAULT GETDATE(),
    ClienteId INT NOT NULL,
    Total DECIMAL(10,2) NOT NULL,
    MetodoPago NVARCHAR(30) NOT NULL,
    Estado NVARCHAR(20) NOT NULL,
    company_id INT NOT NULL,
    CONSTRAINT FK_Ventas_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT UQ_Ventas_Company_Id UNIQUE (company_id, Id),
    CONSTRAINT UQ_Ventas_Company_Codigo UNIQUE (company_id, Codigo),
    CONSTRAINT FK_Ventas_Clientes_Company
        FOREIGN KEY (company_id, ClienteId) REFERENCES dbo.Clientes(company_id, Id),
    CONSTRAINT CK_Ventas_Total CHECK (Total >= 0)
);
GO

/*=============================================================================
  10. DETALLE DE VENTAS
  CostoUnitario guarda el costo del producto en el momento de la venta.
=============================================================================*/
CREATE TABLE dbo.DetalleVenta (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_DetalleVenta PRIMARY KEY,
    VentaId INT NOT NULL,
    ProductoId INT NOT NULL,
    Cantidad INT NOT NULL,
    PrecioUnitario DECIMAL(10,2) NOT NULL,
    Subtotal DECIMAL(10,2) NOT NULL,
    CostoUnitario DECIMAL(10,2) NULL,
    company_id INT NOT NULL,
    CONSTRAINT FK_DetalleVenta_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT FK_DetalleVenta_Ventas_Company
        FOREIGN KEY (company_id, VentaId) REFERENCES dbo.Ventas(company_id, Id),
    CONSTRAINT FK_DetalleVenta_Productos_Company
        FOREIGN KEY (company_id, ProductoId) REFERENCES dbo.Productos(company_id, Id),
    CONSTRAINT CK_DetalleVenta_Cantidad CHECK (Cantidad > 0),
    CONSTRAINT CK_DetalleVenta_Precio CHECK (PrecioUnitario >= 0),
    CONSTRAINT CK_DetalleVenta_Subtotal CHECK (Subtotal >= 0),
    CONSTRAINT CK_DetalleVenta_Costo CHECK (CostoUnitario IS NULL OR CostoUnitario >= 0)
);
GO

/*=============================================================================
  11. NOTIFICACIONES
=============================================================================*/
CREATE TABLE dbo.Notificaciones (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Notificaciones PRIMARY KEY,
    UserId INT NOT NULL,
    Titulo NVARCHAR(150) NOT NULL,
    Mensaje NVARCHAR(500) NOT NULL,
    Categoria VARCHAR(30) NOT NULL,
    Prioridad VARCHAR(20) NOT NULL CONSTRAINT DF_Notificaciones_Prioridad DEFAULT 'Normal',
    Leida BIT NOT NULL CONSTRAINT DF_Notificaciones_Leida DEFAULT 0,
    Fecha DATETIME NOT NULL CONSTRAINT DF_Notificaciones_Fecha DEFAULT GETDATE(),
    FechaLectura DATETIME NULL,
    company_id INT NOT NULL,
    CONSTRAINT FK_Notificaciones_Companies
        FOREIGN KEY (company_id) REFERENCES dbo.companies(id),
    CONSTRAINT FK_Notificaciones_Users_Company
        FOREIGN KEY (company_id, UserId) REFERENCES dbo.users(company_id, id)
);
GO

/*=============================================================================
  12. INDICES DE APOYO
=============================================================================*/
CREATE INDEX IX_Productos_Company_Activo
ON dbo.Productos(company_id, Activo);

CREATE INDEX IX_Ventas_Company_Fecha
ON dbo.Ventas(company_id, Fecha);

CREATE INDEX IX_DetalleVenta_Company_Venta
ON dbo.DetalleVenta(company_id, VentaId);

CREATE INDEX IX_Notificaciones_Company_User_Fecha
ON dbo.Notificaciones(company_id, UserId, Fecha);
GO

/*=============================================================================
  13. DATOS DE DEMOSTRACION - EMPRESAS
=============================================================================*/
INSERT INTO dbo.companies (name)
VALUES
(N'Comercial Gómez'),
(N'Tecnología Digital CR'),
(N'Distribuidora del Sur');
GO

/*=============================================================================
  14. CATEGORIAS DE DEMOSTRACION
=============================================================================*/
INSERT INTO dbo.Categorias (nombre, company_id)
SELECT v.nombre, co.id
FROM (VALUES
    ('Electrónica', N'Comercial Gómez'),
    ('Accesorios', N'Comercial Gómez'),
    ('Oficina', N'Comercial Gómez'),
    ('Computadoras', N'Tecnología Digital CR'),
    ('Periféricos', N'Tecnología Digital CR'),
    ('Alimentos', N'Distribuidora del Sur'),
    ('Bebidas', N'Distribuidora del Sur')
) AS v(nombre, company_name)
INNER JOIN dbo.companies co ON co.name = v.company_name;
GO

/*=============================================================================
  15. CLIENTES DE DEMOSTRACION
=============================================================================*/
INSERT INTO dbo.Clientes (Nombre, Correo, Telefono, direccion, company_id)
SELECT v.Nombre, v.Correo, v.Telefono, v.direccion, co.id
FROM (VALUES
    (N'Carlos Rodríguez', N'carlos@gmail.com', N'88881111', N'San Isidro, Pérez Zeledón', N'Comercial Gómez'),
    (N'María Fernández', N'maria@gmail.com', N'88882222', N'Daniel Flores, Pérez Zeledón', N'Comercial Gómez'),
    (N'José Ramírez', N'jose@gmail.com', N'88883333', N'San Pedro, Pérez Zeledón', N'Comercial Gómez'),
    (N'Ana Martínez', N'ana@gmail.com', N'88884444', N'Cartago', N'Tecnología Digital CR'),
    (N'Luis Vargas', N'luis@gmail.com', N'88885555', N'San José', N'Tecnología Digital CR'),
    (N'Sofía Jiménez', N'sofia@gmail.com', N'88886666', N'Heredia', N'Distribuidora del Sur'),
    (N'Pedro Castro', N'pedro@gmail.com', N'88887777', N'Pérez Zeledón', N'Distribuidora del Sur')
) AS v(Nombre, Correo, Telefono, direccion, company_name)
INNER JOIN dbo.companies co ON co.name = v.company_name;
GO

/*=============================================================================
  16. PROVEEDORES DE DEMOSTRACION
=============================================================================*/
INSERT INTO dbo.Proveedores (Nombre, Telefono, Correo, company_id)
SELECT v.Nombre, v.Telefono, v.Correo, co.id
FROM (VALUES
    ('Tech Solutions CR', '22221111', 'ventas@techsolutions.cr', N'Comercial Gómez'),
    ('Importadora Central', '22222222', 'info@importadoracentral.cr', N'Comercial Gómez'),
    ('Computación Global', '22223333', 'ventas@computacionglobal.cr', N'Tecnología Digital CR'),
    ('Distribuidora Nacional', '22224444', 'pedidos@distribuidora.cr', N'Distribuidora del Sur')
) AS v(Nombre, Telefono, Correo, company_name)
INNER JOIN dbo.companies co ON co.name = v.company_name;
GO

/*=============================================================================
  17. PRODUCTOS DE DEMOSTRACION
  Las categorías y proveedores se buscan por nombre y empresa; no se asumen IDs.
=============================================================================*/
INSERT INTO dbo.Productos
(
    Nombre, Precio, Stock, idCategoria, SKU, ProveedorId,
    Estado, MinStock, Activo, costo, company_id
)
SELECT
    v.Nombre,
    v.Precio,
    v.Stock,
    cat.id,
    v.SKU,
    prov.Id,
    'Disponible',
    v.MinStock,
    1,
    v.costo,
    co.id
FROM (VALUES
    (N'Laptop Lenovo IdeaPad', 450000.00, 8, 'Electrónica', 'ELEC001', 5, 350000.00, N'Comercial Gómez', 'Tech Solutions CR'),
    (N'Mouse inalámbrico Logitech', 12500.00, 25, 'Accesorios', 'ACCE001', 5, 7000.00, N'Comercial Gómez', 'Tech Solutions CR'),
    (N'Teclado mecánico', 35000.00, 4, 'Accesorios', 'ACCE002', 5, 22000.00, N'Comercial Gómez', 'Importadora Central'),
    (N'Monitor Samsung 24 pulgadas', 115000.00, 10, 'Electrónica', 'ELEC002', 5, 85000.00, N'Comercial Gómez', 'Importadora Central'),
    (N'Silla de oficina', 85000.00, 2, 'Oficina', 'OFI001', 5, 55000.00, N'Comercial Gómez', 'Importadora Central'),
    (N'Laptop HP Pavilion', 520000.00, 6, 'Computadoras', 'COMP001', 5, 410000.00, N'Tecnología Digital CR', 'Computación Global'),
    (N'Mouse Gamer RGB', 18000.00, 30, 'Periféricos', 'PERI001', 5, 10000.00, N'Tecnología Digital CR', 'Computación Global'),
    (N'Teclado inalámbrico', 22000.00, 15, 'Periféricos', 'PERI002', 5, 13000.00, N'Tecnología Digital CR', 'Computación Global'),
    (N'Arroz 1 kg', 1500.00, 50, 'Alimentos', 'ALI001', 10, 1100.00, N'Distribuidora del Sur', 'Distribuidora Nacional'),
    (N'Café 500 g', 3500.00, 35, 'Alimentos', 'ALI002', 10, 2600.00, N'Distribuidora del Sur', 'Distribuidora Nacional'),
    (N'Jugo natural', 1200.00, 3, 'Bebidas', 'BEB001', 10, 800.00, N'Distribuidora del Sur', 'Distribuidora Nacional')
) AS v(Nombre, Precio, Stock, CategoriaNombre, SKU, MinStock, costo, company_name, ProveedorNombre)
INNER JOIN dbo.companies co
    ON co.name = v.company_name
INNER JOIN dbo.Categorias cat
    ON cat.company_id = co.id
    AND cat.nombre = v.CategoriaNombre
INNER JOIN dbo.Proveedores prov
    ON prov.company_id = co.id
    AND prov.Nombre = v.ProveedorNombre;
GO

/*=============================================================================
  18. VENTAS DE DEMOSTRACION
=============================================================================*/
INSERT INTO dbo.Ventas
(Codigo, Fecha, ClienteId, Total, MetodoPago, Estado, company_id)
SELECT
    v.Codigo,
    DATEADD(DAY, v.DiasAtras, GETDATE()),
    cl.Id,
    v.Total,
    v.MetodoPago,
    v.Estado,
    co.id
FROM (VALUES
    ('V0001', -10, 462500.00, N'Tarjeta', N'Completada', N'Comercial Gómez', N'carlos@gmail.com'),
    ('V0002', -7, 115000.00, N'Efectivo', N'Completada', N'Comercial Gómez', N'maria@gmail.com'),
    ('V0003', -3, 35000.00, N'SINPE', N'Completada', N'Comercial Gómez', N'jose@gmail.com'),
    ('V0004', -5, 538000.00, N'Tarjeta', N'Completada', N'Tecnología Digital CR', N'ana@gmail.com'),
    ('V0005', -2, 18000.00, N'Efectivo', N'Completada', N'Tecnología Digital CR', N'luis@gmail.com'),
    ('V0006', -1, 4200.00, N'SINPE', N'Completada', N'Distribuidora del Sur', N'sofia@gmail.com'),
    ('V0007', 0, 3500.00, N'Efectivo', N'Pendiente', N'Distribuidora del Sur', N'pedro@gmail.com')
) AS v(Codigo, DiasAtras, Total, MetodoPago, Estado, company_name, ClienteCorreo)
INNER JOIN dbo.companies co ON co.name = v.company_name
INNER JOIN dbo.Clientes cl
    ON cl.company_id = co.id
    AND cl.Correo = v.ClienteCorreo;
GO

/*=============================================================================
  19. DETALLES DE VENTAS
  Se guarda el costo del producto en el momento de registrar la venta.
=============================================================================*/
INSERT INTO dbo.DetalleVenta
(VentaId, ProductoId, Cantidad, PrecioUnitario, Subtotal, CostoUnitario, company_id)
SELECT
    ve.Id,
    pr.Id,
    d.Cantidad,
    d.PrecioUnitario,
    d.Cantidad * d.PrecioUnitario,
    pr.costo,
    co.id
FROM (VALUES
    ('V0001', 'ELEC001', 1, 450000.00, N'Comercial Gómez'),
    ('V0001', 'ACCE001', 1, 12500.00, N'Comercial Gómez'),
    ('V0002', 'ELEC002', 1, 115000.00, N'Comercial Gómez'),
    ('V0003', 'ACCE002', 1, 35000.00, N'Comercial Gómez'),
    ('V0004', 'COMP001', 1, 520000.00, N'Tecnología Digital CR'),
    ('V0004', 'PERI001', 1, 18000.00, N'Tecnología Digital CR'),
    ('V0005', 'PERI001', 1, 18000.00, N'Tecnología Digital CR'),
    ('V0006', 'ALI001', 2, 1500.00, N'Distribuidora del Sur'),
    ('V0006', 'BEB001', 1, 1200.00, N'Distribuidora del Sur'),
    ('V0007', 'ALI002', 1, 3500.00, N'Distribuidora del Sur')
) AS d(CodigoVenta, SKU, Cantidad, PrecioUnitario, company_name)
INNER JOIN dbo.companies co ON co.name = d.company_name
INNER JOIN dbo.Ventas ve
    ON ve.company_id = co.id
    AND ve.Codigo = d.CodigoVenta
INNER JOIN dbo.Productos pr
    ON pr.company_id = co.id
    AND pr.SKU = d.SKU;
GO

/*=============================================================================
  20. VERIFICACION DE INSTALACION
=============================================================================*/
SELECT 'companies' AS Tabla, COUNT(*) AS Registros FROM dbo.companies
UNION ALL SELECT 'Categorias', COUNT(*) FROM dbo.Categorias
UNION ALL SELECT 'Clientes', COUNT(*) FROM dbo.Clientes
UNION ALL SELECT 'Proveedores', COUNT(*) FROM dbo.Proveedores
UNION ALL SELECT 'Productos', COUNT(*) FROM dbo.Productos
UNION ALL SELECT 'users', COUNT(*) FROM dbo.users
UNION ALL SELECT 'CompanyInvitations', COUNT(*) FROM dbo.CompanyInvitations
UNION ALL SELECT 'user_preferences', COUNT(*) FROM dbo.user_preferences
UNION ALL SELECT 'Ventas', COUNT(*) FROM dbo.Ventas
UNION ALL SELECT 'DetalleVenta', COUNT(*) FROM dbo.DetalleVenta
UNION ALL SELECT 'Notificaciones', COUNT(*) FROM dbo.Notificaciones;
GO

/*=============================================================================
  21. VER PRODUCTOS Y CATEGORIAS POR EMPRESA
=============================================================================*/
SELECT
    co.name AS Empresa,
    cat.nombre AS Categoria,
    pr.Nombre AS Producto,
    pr.SKU,
    pr.Precio,
    pr.costo,
    pr.Stock,
    pr.MinStock
FROM dbo.Productos pr
INNER JOIN dbo.companies co ON co.id = pr.company_id
LEFT JOIN dbo.Categorias cat
    ON cat.id = pr.idCategoria
    AND cat.company_id = pr.company_id
ORDER BY co.name, cat.nombre, pr.Nombre;
GO

/*=============================================================================
  22. DETALLE DE VENTAS Y GANANCIA
=============================================================================*/
SELECT
    co.name AS Empresa,
    ve.Codigo AS Venta,
    pr.Nombre AS Producto,
    dv.Cantidad,
    dv.PrecioUnitario,
    dv.CostoUnitario,
    dv.Subtotal,
    (dv.PrecioUnitario - dv.CostoUnitario) * dv.Cantidad AS Ganancia
FROM dbo.DetalleVenta dv
INNER JOIN dbo.Ventas ve
    ON ve.Id = dv.VentaId
    AND ve.company_id = dv.company_id
INNER JOIN dbo.Productos pr
    ON pr.Id = dv.ProductoId
    AND pr.company_id = dv.company_id
INNER JOIN dbo.companies co ON co.id = dv.company_id
ORDER BY co.name, ve.Codigo, dv.Id;
GO

/*=============================================================================
  23. RESUMEN FINANCIERO DE DETALLES DE VENTA
  Es un resumen de los detalles cargados, sin separar estados de venta.
=============================================================================*/
SELECT
    co.name AS Empresa,
    SUM(dv.Subtotal) AS IngresosDetalle,
    SUM(dv.CostoUnitario * dv.Cantidad) AS CostosDetalle,
    SUM((dv.PrecioUnitario - dv.CostoUnitario) * dv.Cantidad) AS GananciaBruta
FROM dbo.DetalleVenta dv
INNER JOIN dbo.companies co ON co.id = dv.company_id
WHERE dv.CostoUnitario IS NOT NULL
GROUP BY co.name
ORDER BY co.name;
GO

/*=============================================================================
  24. LOGIN PARA LA APLICACION (OPCIONAL)
  Ejecutar esta sección con permisos de administrador si se usará autenticación
  SQL Server. CAMBIAR la contraseña de ejemplo antes de ejecutar y no subirla
  al repositorio. Alternativamente, configurar autenticación integrada.
=============================================================================*/
/*
USE master;
GO
CREATE LOGIN [jgmanager_app]
WITH PASSWORD = 'CAMBIAR_POR_UNA_CLAVE_UNICA_Y_SEGURA_2026!';
GO

USE SaaS;
GO
CREATE USER [jgmanager_app] FOR LOGIN [jgmanager_app];
GO
ALTER ROLE db_datareader ADD MEMBER [jgmanager_app];
ALTER ROLE db_datawriter ADD MEMBER [jgmanager_app];
GO
*/

/*=============================================================================
  INSTALACION FINALIZADA
  Configurar el backend con el servidor, la base SaaS y las credenciales
  correspondientes. Nunca guardar contraseñas reales en el frontend.
=============================================================================*/
PRINT 'Instalacion de JGManager completada correctamente.';
GO

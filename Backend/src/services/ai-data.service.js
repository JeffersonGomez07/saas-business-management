import sql from "mssql";

const DEFAULT_DATABASE_TIMEOUT_MS = 8000;

const getDatabaseTimeout = () => {
  const configuredTimeout = Number(process.env.AI_DATABASE_TIMEOUT_MS);
  return Number.isInteger(configuredTimeout) &&
    configuredTimeout > 0 &&
    configuredTimeout <= 60000
    ? configuredTimeout
    : DEFAULT_DATABASE_TIMEOUT_MS;
};

const asNumber = (value) => Number(value ?? 0);

const costsAreComplete = (sales, detailCount, missingCostCount) => {
  if (missingCostCount > 0) return false;
  return detailCount > 0 || sales === 0;
};

const createMonthLabel = (year, month) =>
  new Intl.DateTimeFormat("es-CR", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));

export const createAiDataService = ({
  getPool = async () => (await import("../config/db.js")).default,
  sqlClient = sql,
  timeoutMs,
} = {}) => ({
  async obtenerDatosNegocio(companyId) {
    if (!Number.isSafeInteger(companyId) || companyId <= 0) {
      throw new TypeError("El companyId de la sesión no es válido");
    }

    const pool = await getPool();
    const queryForCompany = async (statement) => {
      const request = pool.request();
      request.timeout = timeoutMs ?? getDatabaseTimeout();
      request.input("companyId", sqlClient.Int, companyId);
      return request.query(statement);
    };

    const [
      ventasMesResult,
      costosMesResult,
      productoMasVendidoResult,
      bajoInventarioResult,
      clientesResult,
      tendenciaResult,
    ] = await Promise.all([
      queryForCompany(`
        /* ai:current-month-sales */
        SELECT
          ISNULL(SUM(v.Total), 0) AS ventas,
          COUNT_BIG(*) AS transacciones
        FROM Ventas v
        WHERE v.company_id = @companyId
          AND v.Estado = 'Completada'
          AND v.Fecha >= DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)
          AND v.Fecha < DATEADD(month, 1, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1));
      `),
      queryForCompany(`
        /* ai:current-month-costs */
        SELECT
          COUNT_BIG(dv.Id) AS detalles,
          SUM(CASE WHEN dv.CostoUnitario IS NULL THEN 1 ELSE 0 END) AS costosFaltantes,
          SUM(CASE WHEN dv.CostoUnitario IS NOT NULL THEN dv.Cantidad * dv.CostoUnitario ELSE 0 END) AS costosRegistrados
        FROM Ventas v
        INNER JOIN DetalleVenta dv
          ON dv.VentaId = v.Id
          AND dv.company_id = @companyId
        WHERE v.company_id = @companyId
          AND v.Estado = 'Completada'
          AND v.Fecha >= DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)
          AND v.Fecha < DATEADD(month, 1, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1));
      `),
      queryForCompany(`
        /* ai:best-selling-product */
        SELECT TOP (1)
          p.Nombre AS producto,
          SUM(dv.Cantidad) AS unidades,
          SUM(dv.Subtotal) AS ingresos
        FROM Ventas v
        INNER JOIN DetalleVenta dv
          ON dv.VentaId = v.Id
          AND dv.company_id = @companyId
        INNER JOIN Productos p
          ON p.Id = dv.ProductoId
          AND p.company_id = @companyId
        WHERE v.company_id = @companyId
          AND v.Estado = 'Completada'
        GROUP BY p.Id, p.Nombre
        ORDER BY SUM(dv.Cantidad) DESC, SUM(dv.Subtotal) DESC;
      `),
      queryForCompany(`
        /* ai:low-stock-products */
        SELECT TOP (10)
          p.Nombre AS producto,
          p.SKU AS sku,
          p.Stock AS stock,
          p.MinStock AS stockMinimo
        FROM Productos p
        WHERE p.company_id = @companyId
          AND p.Activo = 1
          AND p.MinStock IS NOT NULL
          AND p.Stock <= p.MinStock
        ORDER BY p.Stock ASC, p.Nombre ASC;
      `),
      queryForCompany(`
        /* ai:client-count */
        SELECT COUNT_BIG(*) AS clientes
        FROM Clientes c
        WHERE c.company_id = @companyId;
      `),
      queryForCompany(`
        /* ai:sales-trend */
        WITH ventasMensuales AS (
          SELECT
            YEAR(v.Fecha) AS anio,
            MONTH(v.Fecha) AS numeroMes,
            SUM(v.Total) AS ventas
          FROM Ventas v
          WHERE v.company_id = @companyId
            AND v.Estado = 'Completada'
            AND v.Fecha >= DATEADD(month, -5, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1))
            AND v.Fecha < DATEADD(month, 1, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1))
          GROUP BY YEAR(v.Fecha), MONTH(v.Fecha)
        ),
        costosMensuales AS (
          SELECT
            YEAR(v.Fecha) AS anio,
            MONTH(v.Fecha) AS numeroMes,
            COUNT_BIG(dv.Id) AS detalles,
            SUM(CASE WHEN dv.CostoUnitario IS NULL THEN 1 ELSE 0 END) AS costosFaltantes,
            SUM(CASE WHEN dv.CostoUnitario IS NOT NULL THEN dv.Cantidad * dv.CostoUnitario ELSE 0 END) AS costosRegistrados
          FROM Ventas v
          INNER JOIN DetalleVenta dv
            ON dv.VentaId = v.Id
            AND dv.company_id = @companyId
          WHERE v.company_id = @companyId
            AND v.Estado = 'Completada'
            AND v.Fecha >= DATEADD(month, -5, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1))
            AND v.Fecha < DATEADD(month, 1, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1))
          GROUP BY YEAR(v.Fecha), MONTH(v.Fecha)
        )
        SELECT
          ventasMensuales.anio,
          ventasMensuales.numeroMes,
          ventasMensuales.ventas,
          ISNULL(costosMensuales.detalles, 0) AS detalles,
          ISNULL(costosMensuales.costosFaltantes, 0) AS costosFaltantes,
          ISNULL(costosMensuales.costosRegistrados, 0) AS costosRegistrados
        FROM ventasMensuales
        LEFT JOIN costosMensuales
          ON costosMensuales.anio = ventasMensuales.anio
          AND costosMensuales.numeroMes = ventasMensuales.numeroMes
        ORDER BY ventasMensuales.anio, ventasMensuales.numeroMes;
      `),
    ]);

    const ventasMes = ventasMesResult.recordset[0] ?? {};
    const costosMes = costosMesResult.recordset[0] ?? {};
    const ventas = asNumber(ventasMes.ventas);
    const detalles = asNumber(costosMes.detalles);
    const costosFaltantes = asNumber(costosMes.costosFaltantes);
    const costosCompletos = costsAreComplete(ventas, detalles, costosFaltantes);
    const costosRegistrados = asNumber(costosMes.costosRegistrados);

    return {
      periodo: "mes actual",
      ventasMes: {
        ingresos: ventas,
        transaccionesCompletadas: asNumber(ventasMes.transacciones),
        costosProductos: costosCompletos ? costosRegistrados : null,
        gananciaBruta: costosCompletos ? ventas - costosRegistrados : null,
        costosCompletos,
        lineasSinCosto: costosFaltantes,
      },
      productoMasVendido: productoMasVendidoResult.recordset[0]
        ? {
            nombre: productoMasVendidoResult.recordset[0].producto,
            unidades: asNumber(productoMasVendidoResult.recordset[0].unidades),
            ingresos: asNumber(productoMasVendidoResult.recordset[0].ingresos),
          }
        : null,
      productosBajoInventario: bajoInventarioResult.recordset.map((producto) => ({
        nombre: producto.producto,
        sku: producto.sku,
        stock: asNumber(producto.stock),
        stockMinimo: asNumber(producto.stockMinimo),
      })),
      totalClientes: asNumber(clientesResult.recordset[0]?.clientes),
      tendenciaVentasSeisMeses: tendenciaResult.recordset.map((row) => {
        const ventasDelMes = asNumber(row.ventas);
        const detallesDelMes = asNumber(row.detalles);
        const costosFaltantesDelMes = asNumber(row.costosFaltantes);
        const completos = costsAreComplete(
          ventasDelMes,
          detallesDelMes,
          costosFaltantesDelMes,
        );
        const costosDelMes = asNumber(row.costosRegistrados);

        return {
          mes: createMonthLabel(Number(row.anio), Number(row.numeroMes)),
          ventas: ventasDelMes,
          costosProductos: completos ? costosDelMes : null,
          gananciaBruta: completos ? ventasDelMes - costosDelMes : null,
          costosCompletos: completos,
        };
      }),
      gastosOperativosDisponibles: false,
    };
  },
});

export const obtenerDatosNegocio = createAiDataService().obtenerDatosNegocio;

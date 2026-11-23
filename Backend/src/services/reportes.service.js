import sql from "mssql";
import pool from "../config/db.js";
import { calcularMargen } from "../utils/calcularMargen.js";

export const obtenerReportes = async (desde, hasta, companyId) => {

    const request = pool.request();

    request.input("desde", sql.Date, desde);
    request.input("hasta", sql.Date, hasta);
    request.input("companyId", sql.Int, companyId);

    const reportes = await request.query(`
        SELECT
            ISNULL(SUM(dv.subtotal),0) AS Ingresos,
            COUNT(dv.Id) AS Detalles,
            SUM(CASE WHEN dv.CostoUnitario IS NULL THEN 1 ELSE 0 END) AS CostosFaltantes,
            SUM(CASE WHEN dv.CostoUnitario IS NOT NULL THEN dv.cantidad * dv.CostoUnitario ELSE 0 END) AS CostosRegistrados
        FROM DetalleVenta dv
        INNER JOIN Ventas v
            ON dv.ventaId = v.id AND dv.company_id = @companyId
        WHERE
            v.estado = 'Completada'
            AND v.company_id = @companyId
            AND (@desde IS NULL OR v.fecha >= @desde)
            AND (@hasta IS NULL OR v.fecha < DATEADD(day, 1, @hasta));
    `);


    const datos = reportes.recordset[0];


    const ingresos = Number(datos.Ingresos);
    const detalles = Number(datos.Detalles);
    const detallesSinCosto = Number(datos.CostosFaltantes || 0);
    const costosCompletos = detallesSinCosto === 0;
    const costos = costosCompletos ? Number(datos.CostosRegistrados || 0) : null;
    const ganancia = costosCompletos ? ingresos - costos : null;
    const margenGanancia = costosCompletos
        ? calcularMargen(ingresos, costos)
        : null;

    return {
        Ingresos: ingresos,
        Costos: costos,
        Ganancia: ganancia,
        MargenGanancia: margenGanancia,
        CostosCompletos: costosCompletos,
        DetallesSinCosto: detallesSinCosto,
        Detalles: detalles
    };
};
export const analisisFinanciero = async (desde, hasta, companyId) => {

    const ventas = await pool.request()
      .input("desde", sql.Date, desde)
      .input("hasta", sql.Date, hasta)
      .input("companyId", sql.Int, companyId)
      .query(`
      WITH ventasMensuales AS (
        SELECT
          YEAR(v.Fecha) AS anio,
          MONTH(v.Fecha) AS numeroMes,
          SUM(v.Total) AS ventas
        FROM Ventas v
        WHERE v.Estado = 'Completada'
          AND v.company_id = @companyId
          AND (@desde IS NULL OR v.Fecha >= @desde)
          AND (@hasta IS NULL OR v.Fecha < DATEADD(day, 1, @hasta))
        GROUP BY YEAR(v.Fecha), MONTH(v.Fecha)
      ),
      costosMensuales AS (
        SELECT
          YEAR(v.Fecha) AS anio,
          MONTH(v.Fecha) AS numeroMes,
          COUNT(dv.Id) AS detalles,
          SUM(CASE WHEN dv.CostoUnitario IS NULL THEN 1 ELSE 0 END) AS costosFaltantes,
          SUM(CASE WHEN dv.CostoUnitario IS NOT NULL THEN dv.Cantidad * dv.CostoUnitario ELSE 0 END) AS costosRegistrados
        FROM Ventas v
        INNER JOIN DetalleVenta dv
          ON dv.VentaId = v.Id
          AND dv.company_id = @companyId
        WHERE v.Estado = 'Completada'
          AND v.company_id = @companyId
          AND (@desde IS NULL OR v.Fecha >= @desde)
          AND (@hasta IS NULL OR v.Fecha < DATEADD(day, 1, @hasta))
        GROUP BY YEAR(v.Fecha), MONTH(v.Fecha)
      )
      SELECT
        ventasMensuales.anio,
        ventasMensuales.numeroMes,
        LEFT(DATENAME(MONTH, DATEFROMPARTS(ventasMensuales.anio, ventasMensuales.numeroMes, 1)), 3) AS mes,
        ventasMensuales.ventas,
        CASE
          WHEN ISNULL(costosMensuales.costosFaltantes, 0) > 0
            OR (ISNULL(costosMensuales.detalles, 0) = 0 AND ventasMensuales.ventas <> 0)
          THEN CAST(NULL AS DECIMAL(19,2))
          ELSE ISNULL(costosMensuales.costosRegistrados, 0)
        END AS gastos,
        CASE
          WHEN ISNULL(costosMensuales.costosFaltantes, 0) > 0
            OR (ISNULL(costosMensuales.detalles, 0) = 0 AND ventasMensuales.ventas <> 0)
          THEN CAST(NULL AS DECIMAL(19,2))
          ELSE ventasMensuales.ventas - ISNULL(costosMensuales.costosRegistrados, 0)
        END AS ganancia,
        CASE
          WHEN ISNULL(costosMensuales.costosFaltantes, 0) > 0
            OR (ISNULL(costosMensuales.detalles, 0) = 0 AND ventasMensuales.ventas <> 0)
          THEN CAST(0 AS BIT)
          ELSE CAST(1 AS BIT)
        END AS costosCompletos
      FROM ventasMensuales
      LEFT JOIN costosMensuales
        ON costosMensuales.anio = ventasMensuales.anio
        AND costosMensuales.numeroMes = ventasMensuales.numeroMes
      ORDER BY ventasMensuales.anio, ventasMensuales.numeroMes;
    `);
  return ventas.recordset;
};

export const ventasPorCategoria = async (desde, hasta, companyId) => {
    const ventasCategoria = await pool.request()
      .input("desde", sql.Date, desde)
      .input("hasta", sql.Date, hasta)
      .input("companyId", sql.Int, companyId)
      .query(`
        SELECT
          c.nombre AS categoria,
          SUM(dv.subtotal) AS ventas
          FROM detalleventa dv
          INNER JOIN productos p
          ON dv.productoId=p.id AND p.company_id = @companyId
          INNER JOIN categorias c
          ON p.idCategoria=c.id AND c.company_id = @companyId
          INNER JOIN ventas v
          ON dv.ventaId=v.id AND dv.company_id = @companyId
          WHERE v.estado='Completada'
            AND v.company_id = @companyId
            AND (@desde IS NULL OR v.fecha >= @desde)
            AND (@hasta IS NULL OR v.fecha < DATEADD(day, 1, @hasta))
          GROUP BY c.id,c.nombre
          ORDER BY ventas DESC;
    `);
  return ventasCategoria.recordset;
};

export const topProductosVendidos = async (desde, hasta, companyId) => {
    const topProductos = await pool.request()
      .input("desde", sql.Date, desde)
      .input("hasta", sql.Date, hasta)
      .input("companyId", sql.Int, companyId)
      .query(`
      SELECT
        p.nombre AS producto,
        SUM(dv.cantidad) AS ventas,
        SUM(dv.subtotal) AS ingresos
        FROM detalleventa dv
        INNER JOIN productos p
        ON dv.productoId=p.id AND p.company_id = @companyId
        INNER JOIN ventas v
        ON dv.ventaId=v.id AND dv.company_id = @companyId
        WHERE v.estado='Completada'
          AND v.company_id = @companyId
          AND (@desde IS NULL OR v.fecha >= @desde)
          AND (@hasta IS NULL OR v.fecha < DATEADD(day, 1, @hasta))
        GROUP BY p.id,p.nombre
        ORDER BY ventas DESC
    `);
  return topProductos.recordset;
};
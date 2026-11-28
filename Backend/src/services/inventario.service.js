import pool from "../config/db.js";
import sql from "mssql";
import { validarProducto } from "../validators/inventario.validator.js";
import { ValidationError } from "../utils/errors.js";

export const obtenerInventario = async (companyId) => {
  
    const result = await pool.request().input("companyId", sql.Int, companyId).query(`
      SELECT
          COUNT(*) AS totalProductos,
          ISNULL(SUM(Stock * Precio), 0) AS valorInventario,
          ISNULL(SUM(CASE WHEN Stock <= MinStock THEN 1 ELSE 0 END), 0) AS productosBajoStock
      FROM Productos
      WHERE company_id = @companyId
        AND Activo = 1;
    `);

    return result.recordset[0];

};

export const listadoProductos = async (companyId) => {
      const result = await pool.request().input("companyId", sql.Int, companyId).query(`
          SELECT
              p.Id,
              p.Nombre AS Producto,
              p.SKU,
              p.ProveedorId,
              c.Nombre AS Categoria,
              p.Stock,
              p.MinStock,
              p.Precio,
              p.Costo,
              pr.Nombre AS Proveedor,
              p.Estado
              FROM Productos p
              INNER JOIN Categorias c
              ON p.IdCategoria = c.Id AND c.company_id = @companyId
              LEFT JOIN Proveedores pr
              ON p.ProveedorId = pr.Id AND pr.company_id = @companyId
              WHERE p.Activo = 1 AND p.company_id = @companyId
              ORDER BY p.Nombre;
      `);

    return result.recordset;

};

export const obtenerCategorias = async (companyId) => {
    const result = await pool.request().input("companyId", sql.Int, companyId).query(`
      SELECT
        Id AS id,
        Nombre AS nombre
      FROM Categorias
      WHERE company_id = @companyId
      ORDER BY Nombre
    `);

    return result.recordset;

};

export const eliminarProducto = async(id, companyId)=>{

    const productoId = Number(id);
    if (!Number.isInteger(productoId) || productoId <= 0) {
        throw new ValidationError("Identificador de producto inválido");
    }

    const result = await pool.request()
      .input("id", sql.Int, productoId)
      .input("companyId", sql.Int, companyId)
      .query(`
        UPDATE Productos
        SET
          Activo = 0,
          FechaActualizacion = GETDATE()
        WHERE Id=@id AND company_id=@companyId
      `);


    if(result.rowsAffected[0]===0){

        throw new ValidationError("Producto no encontrado", 404);

    }


    return {
        message:"Producto desactivado correctamente"
    };

};

export const actualizarProducto = async(id, datos, companyId)=>{

    const productoId = Number(id);
    if (!Number.isInteger(productoId) || productoId <= 0) {
        throw new ValidationError("Identificador de producto inválido");
    }

    // Misma validación estricta que al crear; devuelve los datos ya normalizados
    const {
        nombre,
        sku,
        categoria,
        proveedor,
        precio,
        stock,
        minStock,
        costo
    } = validarProducto(datos);
    // Si el cliente no envía "costo", se conserva el costo actual
    const actualizarCosto = Object.hasOwn(datos, "costo");

    const categoriaResult = await pool.request()
      .input("categoria", sql.VarChar, categoria)
      .input("companyId", sql.Int, companyId)
      .query("SELECT Id FROM Categorias WHERE Nombre=@categoria AND company_id=@companyId");
    if (!categoriaResult.recordset.length) {
        throw new ValidationError("La categoría no existe");
    }

    let proveedorId = null;
    if (proveedor) {
        const proveedorResult = await pool.request()
          .input("proveedorId", sql.Int, proveedor)
          .input("companyId", sql.Int, companyId)
          .query("SELECT Id FROM Proveedores WHERE Id=@proveedorId AND company_id=@companyId");
        if (!proveedorResult.recordset.length) {
            throw new ValidationError("El proveedor no existe");
        }
        proveedorId = proveedorResult.recordset[0].Id;
    }

    const result = await pool.request()

    .input("id", sql.Int, productoId)
    .input("nombre", sql.NVarChar(100), nombre)
    .input("sku", sql.VarChar(50), sku || null)
    .input("categoriaId", sql.Int, categoriaResult.recordset[0].Id)
    .input("proveedorId", sql.Int, proveedorId)
    .input("precio", sql.Decimal(10,2), precio)
    .input("costo", sql.Decimal(10,2), costo)
    .input("actualizarCosto", sql.Bit, actualizarCosto)
    .input("stock", sql.Int, stock)
    .input("minStock", sql.Int, minStock)
    .input("companyId", sql.Int, companyId)

    .query(`
        UPDATE Productos
        SET
            Nombre=@nombre,
            SKU=@sku,
            idCategoria=@categoriaId,
            ProveedorId=@proveedorId,
            Precio=@precio,
            Costo=CASE WHEN @actualizarCosto = 1 THEN @costo ELSE Costo END,
            Stock=@stock,
            MinStock=@minStock,
            FechaActualizacion=GETDATE()
        WHERE Id=@id AND company_id=@companyId
    `);

    if (result.rowsAffected[0] === 0) {
        throw new ValidationError("Producto no encontrado", 404);
    }


    return {
        message:"Producto actualizado"
    };

};

export const agregarProducto = async(datos, companyId)=>{
  try {

    const {
      nombre,
      sku,
      categoria,
      proveedor,
      precio,
      stock,
      minStock,
      costo
    } = validarProducto(datos);

    // Buscar id de categoría
    const categoriaResult = await pool.request()
      .input("Categoria", sql.VarChar, categoria)
      .input("companyId", sql.Int, companyId)
      .query(`
        SELECT id 
        FROM Categorias
        WHERE nombre = @Categoria AND company_id = @companyId
      `);


    if(categoriaResult.recordset.length === 0){
    throw new ValidationError("La categoría no existe");
}

    const idCategoria = categoriaResult.recordset[0].id;



    // Buscar proveedor
    let proveedorId = null;

    if (proveedor) {
      const proveedorResult = await pool.request()
        .input("Proveedor", sql.Int, proveedor)
        .input("companyId", sql.Int, companyId)
        .query(`
          SELECT Id
          FROM Proveedores
          WHERE Id = @Proveedor AND company_id = @companyId
        `);

      if (!proveedorResult.recordset.length) {
        throw new ValidationError("El proveedor no existe");
      }
      proveedorId = proveedorResult.recordset[0].Id;
    }



    await pool.request()
      .input("Nombre", sql.NVarChar(100), nombre)
      .input("Precio", sql.Decimal(10,2), precio)
      .input("Stock", sql.Int, stock)
      .input("CategoriaId", sql.Int, idCategoria)
      .input("SKU", sql.VarChar(50), sku)
      .input("ProveedorId", sql.Int, proveedorId)
      .input("MinStock", sql.Int, minStock)
      .input("Costo", sql.Decimal(10,2), costo)
      .input("companyId", sql.Int, companyId)
      .query(`
        INSERT INTO Productos
        (
          Nombre,
          Precio,
          Stock,
          idCategoria,
          SKU,
          ProveedorId,
          MinStock,
          Costo,
          company_id
        )
        VALUES
        (
          @Nombre,
          @Precio,
          @Stock,
          @CategoriaId,
          @SKU,
          @ProveedorId,
          @MinStock,
          @Costo,
          @companyId
        )
      `);



    return {
      mensaje:"Producto agregado correctamente"
      };


  }catch(error){

    console.error(error);

    throw error;

  }
}

export const obtenerProveedores = async(companyId)=>{

    const result = await pool.request().input("companyId", sql.Int, companyId).query(`
      SELECT
        Id,
        Nombre
      FROM Proveedores
      WHERE company_id = @companyId
      ORDER BY Nombre
    `);


    return result.recordset;

};
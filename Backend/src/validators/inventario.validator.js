import { ValidationError } from "../utils/errors.js";

const MAX_DECIMAL = 99999999.99; // DECIMAL(10,2)
const MAX_CANTIDAD = 1_000_000;

const vacio = (valor) => valor === undefined || valor === null || valor === "";

// Convierte number o string numérico a number; cualquier otra cosa -> NaN.
const aNumero = (valor) => {
  if (typeof valor === "number") return valor;
  if (typeof valor === "string" && valor.trim() !== "") return Number(valor);
  return NaN;
};

const redondear2 = (n) => Math.round(n * 100) / 100;

const textoRequerido = (valor, campo, max) => {
  if (typeof valor !== "string" || !valor.trim()) {
    throw new ValidationError(`${campo} requerido`);
  }
  const limpio = valor.trim();
  if (limpio.length > max) {
    throw new ValidationError(`${campo} no puede superar ${max} caracteres`);
  }
  return limpio;
};

const enteroEnRango = (valor, campo, min, max) => {
  const n = aNumero(valor);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ValidationError(
      `${campo} inválido: debe ser un número entero entre ${min} y ${max}`
    );
  }
  return n;
};

export const validarCosto = (costo) => {
  if (vacio(costo)) return null;
  const n = aNumero(costo);
  if (!Number.isFinite(n) || n < 0 || n > MAX_DECIMAL) {
    throw new ValidationError("Costo inválido");
  }
  return redondear2(n);
};

// Valida y NORMALIZA un producto (creación y actualización usan la misma regla).
export const validarProducto = (datos) => {
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
    throw new ValidationError("Datos del producto requeridos");
  }

  const nombre = textoRequerido(datos.nombre, "Nombre", 100);
  const categoria = textoRequerido(datos.categoria, "Categoría", 100);

  let sku = null;
  if (!vacio(datos.sku)) {
    if (typeof datos.sku !== "string" || datos.sku.trim().length > 50) {
      throw new ValidationError("SKU inválido (máximo 50 caracteres)");
    }
    sku = datos.sku.trim() || null;
  }

  let proveedor = null;
  if (!vacio(datos.proveedor)) {
    proveedor = enteroEnRango(datos.proveedor, "Proveedor", 1, 2147483647);
  }

  const precio = aNumero(datos.precio);
  if (!Number.isFinite(precio) || precio <= 0 || precio > MAX_DECIMAL) {
    throw new ValidationError("Precio inválido");
  }

  return {
    nombre,
    sku,
    categoria,
    proveedor,
    precio: redondear2(precio),
    costo: validarCosto(datos.costo),
    stock: enteroEnRango(datos.stock, "Stock", 0, MAX_CANTIDAD),
    minStock: enteroEnRango(datos.minStock, "Stock mínimo", 0, MAX_CANTIDAD),
  };
};
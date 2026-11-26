import { ValidationError } from "../utils/errors.js";

export const validarVenta = (venta) => {
  if (!venta || typeof venta !== "object") {
    throw new ValidationError("Solicitud inválida");
  }

  const clienteId = Number(venta.clienteId);
  if (!Number.isInteger(clienteId) || clienteId <= 0) {
    throw new ValidationError("Cliente requerido");
  }

  if (typeof venta.metodoPago !== "string" || !venta.metodoPago.trim()) {
    throw new ValidationError("Método de pago requerido");
  }

  if (!Array.isArray(venta.productos) || venta.productos.length === 0) {
    throw new ValidationError("Debe agregar productos");
  }

  if (venta.productos.length > 100) {
    throw new ValidationError("Demasiados productos en una sola venta");
  }

  for (const item of venta.productos) {
    const productoId = Number(item?.productoId);
    const cantidad = Number(item?.cantidad);

    if (!Number.isInteger(productoId) || productoId <= 0) {
      throw new ValidationError("Producto inválido");
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new ValidationError("La cantidad debe ser un entero mayor que 0");
    }
  }
};
import test from "node:test";
import assert from "node:assert/strict";
import { validarVenta } from "../src/validators/ventas.validator.js";
import { ValidationError } from "../src/utils/errors.js";

const ventaValida = () => ({
  clienteId: 1,
  metodoPago: "Efectivo",
  productos: [{ productoId: 2, cantidad: 3 }],
});

test("acepta una venta válida", () => {
  assert.doesNotThrow(() => validarVenta(ventaValida()));
});

test("acepta ids enviados como texto, como los manda el formulario", () => {
  const venta = ventaValida();
  venta.clienteId = "1";
  venta.productos = [{ productoId: "2", cantidad: 3 }];
  assert.doesNotThrow(() => validarVenta(venta));
});

test("rechaza ventas inválidas con un ValidationError 400", () => {
  const casos = [
    [null, /Solicitud inválida/],
    [{ ...ventaValida(), clienteId: undefined }, /Cliente requerido/],
    [{ ...ventaValida(), clienteId: 0 }, /Cliente requerido/],
    [{ ...ventaValida(), metodoPago: "   " }, /Método de pago/],
    [{ ...ventaValida(), productos: [] }, /Debe agregar productos/],
    [{ ...ventaValida(), productos: "x" }, /Debe agregar productos/],
    [{ ...ventaValida(), productos: [{ productoId: "abc", cantidad: 1 }] }, /Producto inválido/],
    [{ ...ventaValida(), productos: [{ productoId: 2, cantidad: 0 }] }, /cantidad/],
    [{ ...ventaValida(), productos: [{ productoId: 2, cantidad: -1 }] }, /cantidad/],
    [{ ...ventaValida(), productos: [{ productoId: 2, cantidad: 1.5 }] }, /cantidad/],
    [
      {
        ...ventaValida(),
        productos: Array.from({ length: 101 }, () => ({ productoId: 2, cantidad: 1 })),
      },
      /Demasiados productos/,
    ],
  ];

  for (const [venta, mensaje] of casos) {
    assert.throws(
      () => validarVenta(venta),
      (error) =>
        error instanceof ValidationError &&
        error.statusCode === 400 &&
        mensaje.test(error.message)
    );
  }
});
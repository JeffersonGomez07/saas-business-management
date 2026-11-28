import test from "node:test";
import assert from "node:assert/strict";
import { validarProducto, validarCosto } from "../src/validators/inventario.validator.js";
import { ValidationError } from "../src/utils/errors.js";

const base = {
  nombre: "Mouse inalámbrico",
  sku: "ACCE001",
  categoria: "Accesorios",
  proveedor: 3,
  precio: 12500,
  costo: 7000,
  stock: 25,
  minStock: 5,
};

const rechaza = (cambios, mensaje) =>
  assert.throws(
    () => validarProducto({ ...base, ...cambios }),
    (e) => e instanceof ValidationError && e.statusCode === 400 && (!mensaje || mensaje.test(e.message))
  );

test("acepta un producto válido y lo normaliza", () => {
  const r = validarProducto({ ...base, nombre: "  Mouse  ", precio: "12500.499", stock: "25" });
  assert.equal(r.nombre, "Mouse");
  assert.equal(r.precio, 12500.5);
  assert.equal(r.stock, 25);
});

test("campos opcionales vacíos se convierten en null", () => {
  const r = validarProducto({ ...base, sku: "", proveedor: null, costo: "" });
  assert.equal(r.sku, null);
  assert.equal(r.proveedor, null);
  assert.equal(r.costo, null);
});

test("rechaza nombre o categoría vacíos o no textuales", () => {
  rechaza({ nombre: "   " }, /Nombre/);
  rechaza({ nombre: 123 }, /Nombre/);
  rechaza({ categoria: undefined }, /Categoría/);
});

test("rechaza precios no numéricos, cero, negativos o fuera de rango", () => {
  rechaza({ precio: "abc" }, /Precio/);
  rechaza({ precio: undefined }, /Precio/);
  rechaza({ precio: null }, /Precio/);
  rechaza({ precio: 0 }, /Precio/);
  rechaza({ precio: -5 }, /Precio/);
  rechaza({ precio: Infinity }, /Precio/);
  rechaza({ precio: [1] }, /Precio/);
  rechaza({ precio: 1e12 }, /Precio/);
});

test("stock y stock mínimo deben ser enteros dentro de rango", () => {
  rechaza({ stock: -1 }, /Stock/);
  rechaza({ stock: 1.5 }, /Stock/);
  rechaza({ stock: "diez" }, /Stock/);
  rechaza({ stock: undefined }, /Stock/);
  rechaza({ stock: 2_000_000 }, /Stock/);
  rechaza({ minStock: -3 }, /mínimo/);
  rechaza({ minStock: undefined }, /mínimo/);
});

test("rechaza proveedor no entero y SKU demasiado largo", () => {
  rechaza({ proveedor: "x" }, /Proveedor/);
  rechaza({ proveedor: 0 }, /Proveedor/);
  rechaza({ sku: "A".repeat(51) }, /SKU/);
  rechaza({ sku: 123 }, /SKU/);
});

test("rechaza cuerpos que no son objetos", () => {
  for (const malo of [undefined, null, "texto", 5, []]) {
    assert.throws(() => validarProducto(malo), ValidationError);
  }
});

test("validarCosto acepta vacío y rechaza negativos o no numéricos", () => {
  assert.equal(validarCosto(null), null);
  assert.equal(validarCosto(""), null);
  assert.equal(validarCosto("10.5"), 10.5);
  assert.throws(() => validarCosto(-1), ValidationError);
  assert.throws(() => validarCosto("abc"), ValidationError);
});
import test from "node:test";
import assert from "node:assert/strict";
import { crearRequireRole } from "../src/middlewares/roles.middleware.js";

const invocar = async (rolEnBD, rolesPermitidos, user = { id: 1, companyId: 1 }) => {
  const requireRole = crearRequireRole(async () => rolEnBD);
  const req = { user };
  const res = {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let siguiente = false;
  await requireRole(...rolesPermitidos)(req, res, () => { siguiente = true; });
  return { req, res, siguiente };
};

test("permite el acceso al rol autorizado", async () => {
  const { siguiente, req } = await invocar("owner", ["owner", "admin"]);
  assert.equal(siguiente, true);
  assert.equal(req.user.role, "owner");
});

test("rechaza con 403 a un miembro en una operación de administración", async () => {
  const { res, siguiente } = await invocar("member", ["owner", "admin"]);
  assert.equal(res.statusCode, 403);
  assert.equal(siguiente, false);
});

test("rechaza con 403 si el usuario ya no existe en la empresa", async () => {
  const { res, siguiente } = await invocar(null, ["owner", "admin"]);
  assert.equal(res.statusCode, 403);
  assert.equal(siguiente, false);
});

test("rechaza con 401 si no hay identidad autenticada", async () => {
  const { res, siguiente } = await invocar("owner", ["owner"], null);
  assert.equal(res.statusCode, 401);
  assert.equal(siguiente, false);
});

test("pasa el error al manejador si falla la consulta de rol", async () => {
  const requireRole = crearRequireRole(async () => { throw new Error("BD caída"); });
  let recibido = null;
  await requireRole("owner")({ user: { id: 1, companyId: 1 } }, {}, (e) => { recibido = e; });
  assert.equal(recibido?.message, "BD caída");
});
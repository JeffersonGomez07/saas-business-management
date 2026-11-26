import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import sql from "mssql";
import { createAiController } from "../src/controllers/ai.controller.js";
import { verifyToken } from "../src/middlewares/auth.middleware.js";
import { createAiRouter } from "../src/routes/ai.routes.js";
import { createAiDataService } from "../src/services/ai-data.service.js";
import {
  AiProviderError,
  createAiProviderService,
} from "../src/services/ai-provider.service.js";
import {
  createAiService,
  MAX_AI_MESSAGE_LENGTH,
  validarMensaje,
} from "../src/services/ai.service.js";

const testSecret = "ai-tests-secret-with-at-least-32-characters";
process.env.JWT_SECRET = testSecret;

const createTestServer = async (t, service) => {
  const app = express();
  app.use(express.json());
  app.use("/api", verifyToken);
  app.use("/api/ai", createAiRouter(createAiController(service)));

  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const { port } = server.address();
  return `http://127.0.0.1:${port}/api/ai/chat`;
};

const tokenForCompany = (companyId) =>
  jwt.sign({ id: 1, companyId }, testSecret, { expiresIn: "5m" });

test("JGManager AI route requires JWT authentication", async (t) => {
  const url = await createTestServer(t, {
    responder: async () => "No debe ejecutarse",
  });

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "¿Cuánto vendí?" }),
  });

  assert.equal(response.status, 401);
});

test("JGManager AI validates the message and never accepts a client companyId", async (t) => {
  let calls = 0;
  const service = createAiService({
    getBusinessData: async () => {
      calls += 1;
      return {};
    },
    generateAnswer: async () => "Respuesta",
  });
  const url = await createTestServer(t, service);
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${tokenForCompany(7)}`,
  };

  const invalidMessage = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ message: "  " }),
  });
  assert.equal(invalidMessage.status, 400);

  const oversizedMessage = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ message: "x".repeat(MAX_AI_MESSAGE_LENGTH + 1) }),
  });
  assert.equal(oversizedMessage.status, 400);

  const clientCompany = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ message: "¿Cuánto vendí?", companyId: 99 }),
  });
  assert.equal(clientCompany.status, 400);
  assert.equal(calls, 0);

  assert.throws(() => validarMensaje(" \n "), /pregunta/);
  assert.equal(validarMensaje("  ¿Cuánto vendí?  "), "¿Cuánto vendí?");
});

test("business data queries are parameterized and isolated by authenticated company", async () => {
  const calls = [];
  const fakePool = {
    request() {
      const inputs = {};
      return {
        timeout: undefined,
        input(name, type, value) {
          inputs[name] = { type, value };
          return this;
        },
        async query(statement) {
          const tag = statement.match(/ai:([a-z-]+)/)?.[1];
          const companyId = inputs.companyId?.value;
          calls.push({
            companyId,
            statement,
            timeout: this.timeout,
          });

          const rows = {
            "current-month-sales": [{
              ventas: companyId * 100,
              transacciones: 1,
            }],
            "current-month-costs": [{
              detalles: 1,
              costosFaltantes: 0,
              costosRegistrados: companyId * 20,
            }],
            "best-selling-product": [{
              producto: `Producto ${companyId}`,
              unidades: companyId,
              ingresos: companyId * 100,
            }],
            "low-stock-products": [{
              producto: `Producto bajo ${companyId}`,
              sku: `SKU-${companyId}`,
              stock: 1,
              stockMinimo: 3,
            }],
            "client-count": [{ clientes: companyId }],
            "sales-trend": [],
          };

          return { recordset: rows[tag] };
        },
      };
    },
  };
  const dataService = createAiDataService({
    getPool: async () => fakePool,
    sqlClient: sql,
    timeoutMs: 5000,
  });

  const [companyA, companyB] = await Promise.all([
    dataService.obtenerDatosNegocio(1),
    dataService.obtenerDatosNegocio(2),
  ]);

  assert.equal(companyA.ventasMes.ingresos, 100);
  assert.equal(companyA.productoMasVendido.nombre, "Producto 1");
  assert.equal(companyA.totalClientes, 1);
  assert.equal(companyB.ventasMes.ingresos, 200);
  assert.equal(companyB.productoMasVendido.nombre, "Producto 2");
  assert.equal(companyB.totalClientes, 2);
  assert.equal("companyId" in companyA, false);
  assert.equal(calls.length, 12);

  for (const call of calls) {
    assert.ok(call.statement.includes("company_id = @companyId"));
    assert.ok(call.companyId === 1 || call.companyId === 2);
    assert.equal(call.timeout, 5000);
  }
});

test("business data marks profit unavailable when product costs are missing", async () => {
  const fakePool = {
    request() {
      const inputs = {};
      return {
        timeout: undefined,
        input(name, type, value) {
          inputs[name] = value;
          return this;
        },
        async query(statement) {
          const tag = statement.match(/ai:([a-z-]+)/)?.[1];
          const rows = {
            "current-month-sales": [{ ventas: 500, transacciones: 2 }],
            "current-month-costs": [{
              detalles: 2,
              costosFaltantes: 1,
              costosRegistrados: 80,
            }],
            "best-selling-product": [],
            "low-stock-products": [],
            "client-count": [{ clientes: 0 }],
            "sales-trend": [],
          };
          assert.equal(inputs.companyId, 5);
          return { recordset: rows[tag] };
        },
      };
    },
  };
  const dataService = createAiDataService({ getPool: async () => fakePool });
  const data = await dataService.obtenerDatosNegocio(5);

  assert.equal(data.ventasMes.costosProductos, null);
  assert.equal(data.ventasMes.gananciaBruta, null);
  assert.equal(data.ventasMes.costosCompletos, false);
  assert.equal(data.ventasMes.lineasSinCosto, 1);
});

test("Gemini provider uses a private API key and returns a safe provider error", async () => {
  let requestOptions;
  const provider = createAiProviderService({
    apiKey: "test-key-not-a-real-secret",
    model: "gemini-2.5-flash",
    fetchImpl: async (url, options) => {
      requestOptions = { url, options };
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: "Respuesta en español" }] } }],
        }),
      };
    },
  });

  const answer = await provider.generarRespuesta({
    message: "¿Cuánto vendí?",
    businessData: { ventasMes: { ingresos: 100 } },
  });
  assert.equal(answer, "Respuesta en español");
  assert.equal(requestOptions.options.headers["x-goog-api-key"], "test-key-not-a-real-secret");
  assert.equal(requestOptions.url.includes("test-key-not-a-real-secret"), false);

  const failedProvider = createAiProviderService({
    apiKey: "test-key",
    fetchImpl: async () => ({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      text: async () => "quota exceeded",
    }),
  });
  await assert.rejects(
    failedProvider.generarRespuesta({ message: "¿Cuánto vendí?", businessData: {} }),
    (error) => error instanceof AiProviderError &&
      error.code === "AI_PROVIDER_UPSTREAM" &&
      !error.message.includes("429"),
  );

  const unconfiguredProvider = createAiProviderService({
    apiKey: "",
    fetchImpl: async () => {
      throw new Error("No debe llamar al proveedor sin API key");
    },
  });
  await assert.rejects(
    unconfiguredProvider.generarRespuesta({ message: "¿Cuánto vendí?", businessData: {} }),
    (error) => error instanceof AiProviderError &&
      error.code === "AI_PROVIDER_NOT_CONFIGURED" &&
      error.statusCode === 503,
  );
});

import "dotenv/config";
import bcrypt from "bcrypt";
import sql from "mssql";
import pool, { poolConnect } from "../src/config/db.js";

const EMAIL = process.env.DEMO_EMAIL ?? "demo@jgmanager.test";
const PASSWORD = process.env.DEMO_PASSWORD ?? "Demo12345!";
const EMPRESA = process.env.DEMO_COMPANY ?? "Comercial Gómez";

try {
  await poolConnect;

  const empresa = await pool
    .request()
    .input("name", sql.NVarChar(150), EMPRESA)
    .query("SELECT id FROM dbo.companies WHERE name = @name");

  if (!empresa.recordset.length) {
    throw new Error(
      `No existe la empresa "${EMPRESA}". Instala Script/schema.sql o define DEMO_COMPANY.`
    );
  }

  const companyId = empresa.recordset[0].id;
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const existente = await new sql.Request(transaction)
      .input("email", sql.VarChar(150), EMAIL)
      .query("SELECT id FROM dbo.users WHERE email = @email");

    let userId;

    if (existente.recordset.length) {
      userId = existente.recordset[0].id;
      await new sql.Request(transaction)
        .input("id", sql.Int, userId)
        .input("password", sql.VarChar(255), passwordHash)
        .input("companyId", sql.Int, companyId)
        .input("companyName", sql.VarChar(150), EMPRESA)
        .query(`
          UPDATE dbo.users
          SET password = @password,
              company_id = @companyId,
              company_name = @companyName,
              company_role = 'owner'
          WHERE id = @id
        `);
    } else {
      const creado = await new sql.Request(transaction)
        .input("name", sql.VarChar(100), "Usuario Demo")
        .input("companyName", sql.VarChar(150), EMPRESA)
        .input("companyId", sql.Int, companyId)
        .input("email", sql.VarChar(150), EMAIL)
        .input("password", sql.VarChar(255), passwordHash)
        .query(`
          INSERT INTO dbo.users (name, company_name, company_id, company_role, email, password)
          OUTPUT INSERTED.id
          VALUES (@name, @companyName, @companyId, 'owner', @email, @password)
        `);
      userId = creado.recordset[0].id;
    }

    await new sql.Request(transaction)
      .input("userId", sql.Int, userId)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM dbo.user_preferences WHERE user_id = @userId)
          INSERT INTO dbo.user_preferences (user_id) VALUES (@userId)
      `);

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }

  console.log("Usuario demo listo.");
  console.log(`  Empresa:    ${EMPRESA}`);
  console.log(`  Correo:     ${EMAIL}`);
  console.log(`  Contraseña: ${PASSWORD}`);
} catch (error) {
  console.error("No se pudo crear el usuario demo:", error.message);
  process.exitCode = 1;
} finally {
  await pool.close();
}
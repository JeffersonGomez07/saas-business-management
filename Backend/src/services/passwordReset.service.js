import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import sql from "mssql";
import pool from "../config/db.js";
import { getUserByEmail } from "../models/user.model.js";
import { enviarCorreoRecuperacion } from "./mail.service.js";
import { ValidationError } from "../utils/errors.js";

export const MINUTOS_VALIDEZ = 60;

// Solo se guarda el hash del token; el token real viaja únicamente por correo.
export const hashToken = (token) => createHash("sha256").update(token).digest();

export const solicitarRecuperacion = async (emailCrudo) => {
  const email = emailCrudo.trim().toLowerCase();
  const user = await getUserByEmail(email);

  // Si el correo no existe no se hace nada; el controlador responde igual
  // en ambos casos para no revelar qué correos están registrados.
  if (!user) return;

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);

  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    // Invalida solicitudes anteriores todavía pendientes
    await new sql.Request(transaction)
      .input("userId", sql.Int, user.id)
      .query(`
        UPDATE dbo.PasswordResets
        SET used_at = SYSDATETIME()
        WHERE user_id = @userId AND used_at IS NULL
      `);

    await new sql.Request(transaction)
      .input("userId", sql.Int, user.id)
      .input("tokenHash", sql.VarBinary(32), tokenHash)
      .input("minutos", sql.Int, MINUTOS_VALIDEZ)
      .query(`
        INSERT INTO dbo.PasswordResets (user_id, token_hash, expires_at)
        VALUES (@userId, @tokenHash, DATEADD(MINUTE, @minutos, SYSDATETIME()))
      `);

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }

  const base = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const enlace = `${base}/restablecer-password?token=${encodeURIComponent(token)}`;

  // Sin await: el tiempo de respuesta no delata si el correo existe.
  enviarCorreoRecuperacion({
    to: user.email,
    nombre: user.name,
    enlace,
    minutos: MINUTOS_VALIDEZ,
  }).catch((error) => console.error("Error enviando correo de recuperación:", error));
};

export const restablecerPassword = async (token, passwordNueva) => {
  const tokenHash = hashToken(token);
  const passwordHash = await bcrypt.hash(passwordNueva, 10);

  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    const encontrado = await new sql.Request(transaction)
      .input("tokenHash", sql.VarBinary(32), tokenHash)
      .query(`
        SELECT TOP (1) Id, user_id
        FROM dbo.PasswordResets WITH (UPDLOCK, ROWLOCK)
        WHERE token_hash = @tokenHash
          AND used_at IS NULL
          AND expires_at > SYSDATETIME()
      `);

    const solicitud = encontrado.recordset[0];
    if (!solicitud) {
      throw new ValidationError("El enlace es inválido o ya expiró. Solicita uno nuevo.");
    }

    await new sql.Request(transaction)
      .input("userId", sql.Int, solicitud.user_id)
      .input("password", sql.VarChar(255), passwordHash)
      .query(`
        UPDATE dbo.users
        SET password = @password, updated_at = GETDATE()
        WHERE id = @userId
      `);

    // El token queda usado (y cualquier otro pendiente del usuario también)
    await new sql.Request(transaction)
      .input("userId", sql.Int, solicitud.user_id)
      .query(`
        UPDATE dbo.PasswordResets
        SET used_at = SYSDATETIME()
        WHERE user_id = @userId AND used_at IS NULL
      `);

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};
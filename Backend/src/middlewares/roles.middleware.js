// Autorización por rol. Se usa DESPUÉS de verifyToken.
// El rol se consulta en la base de datos en cada petición sensible, así un
// cambio de rol (o una baja) surte efecto de inmediato sin esperar a que el
// JWT expire.

export const ROLES = Object.freeze({
  OWNER: "owner",
  ADMIN: "admin",
  MEMBER: "member",
});

export const crearRequireRole = (obtenerRol) => (...rolesPermitidos) =>
  async (req, res, next) => {
    try {
      if (!req.user?.id || !req.user?.companyId) {
        return res.status(401).json({ message: "No autorizado" });
      }

      const rol = await obtenerRol(req.user.id, req.user.companyId);

      if (!rol || !rolesPermitidos.includes(rol)) {
        return res
          .status(403)
          .json({ message: "No tienes permisos para realizar esta acción" });
      }

      req.user.role = rol;
      return next();
    } catch (error) {
      return next(error);
    }
  };

const obtenerRolDesdeBD = async (userId, companyId) => {
  // Imports dinámicos: así los tests unitarios no abren conexión a SQL Server.
  const { default: pool, poolConnect } = await import("../config/db.js");
  const { default: sql } = await import("mssql");
  await poolConnect;

  const result = await pool
    .request()
    .input("userId", sql.Int, userId)
    .input("companyId", sql.Int, companyId)
    .query(
      "SELECT company_role FROM dbo.users WHERE id = @userId AND company_id = @companyId"
    );

  return result.recordset[0]?.company_role ?? null;
};

export const requireRole = crearRequireRole(obtenerRolDesdeBD);
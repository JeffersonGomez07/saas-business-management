import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { verifyToken } from "./src/middlewares/auth.middleware.js";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { errorHandler } from "./src/middlewares/errorhandler.js";

const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(backendDirectory, ".env") });

const app = express(); // Crear instancia de Express

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(","),
  })
);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Inténtalo de nuevo más tarde." },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Estás enviando demasiadas consultas. Espera un momento." },
});

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use(express.json()); // Middleware para parsear JSON en las solicitudes


// Importar rutas
import authRoutes from "./src/routes/auth.routes.js";
import userRoutes from "./src/routes/user.routes.js";
import dashboardRoutes from "./src/routes/dashboard.routes.js";
import ventasRoutes from "./src/routes/ventas.routes.js";
import inventarioRoutes from "./src/routes/inventario.routes.js";
import clientesRoutes from "./src/routes/clientes.routes.js";
import reportesRoutes from "./src/routes/reportes.routes.js";
import aiRoutes from "./src/routes/ai.routes.js";
import profileRoutes from "./src/routes/profile.routes.js";
import notificacionesRoutes from "./src/routes/notificaciones.routes.js"
import invitacionesRoutes from "./src/routes/invitaciones.routes.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET debe configurarse con al menos 32 caracteres");
}

// Registrar las rutas de usuario
app.use("/api/auth", authLimiter, authRoutes);

app.use("/api", verifyToken);
app.use("/api/users", userRoutes);
// Registrar las rutas del dashboard
app.use("/api/dashboard", dashboardRoutes);
// Registrar las rutas de ventas
app.use("/api", ventasRoutes);
// Registrar las rutas de inventario
app.use("/api", inventarioRoutes);
// Registrar las rutas de clientes
app.use("/api", clientesRoutes);
// Registrar las rutas de reportes
app.use("/api/reportes", reportesRoutes);

app.use("/api/ai", aiLimiter, aiRoutes);
// Registrar las rutas de profiles
app.use("/api/profile", profileRoutes);
app.use("/api/companies/invitations", invitacionesRoutes);

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use("/api/notificaciones", notificacionesRoutes)

app.use(errorHandler);

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
    console.log(`Servidor escuchando en el puerto ${port}`);
});
export default app;
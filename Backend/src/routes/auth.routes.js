import express from "express";
import rateLimit from "express-rate-limit";
import { login, register, forgotPassword, resetPassword } from "../controllers/auth.controller.js";
import {
    validarLogin,
    validarRegistro,
    validarOlvidoPassword,
    validarRestablecerPassword
} from "../validators/auth.validator.js";

const router = express.Router();

// Límite más estricto para pedir correos de recuperación (evita spam/abuso)
const forgotLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Demasiadas solicitudes. Inténtalo de nuevo más tarde." },
});

router.post("/login", validarLogin, login);

router.post("/register", validarRegistro, register);

router.post("/forgot-password", forgotLimiter, validarOlvidoPassword, forgotPassword);

router.post("/reset-password", validarRestablecerPassword, resetPassword);

export default router;
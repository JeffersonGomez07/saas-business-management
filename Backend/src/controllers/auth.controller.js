import * as authService from "../services/auth.service.js";
import { solicitarRecuperacion, restablecerPassword} from "../services/passwordReset.service.js";

export const login = async (req, res) => {
    try {

        const usuario = await authService.login(req.body);

        res.json(usuario);

    } catch (error) {

        console.error(error);

        res.status(400).json({
            message: error.message
        });

    }
};

export const register = async (req, res) => {
    try {

        const usuario = await authService.register(req.body);

        res.status(201).json({
            message: "Usuario registrado correctamente",
            usuario
        });

    } catch (error) {

        res.status(400).json({
            message: error.message
        });

    }
};
const MENSAJE_RECUPERACION =
    "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.";

export const forgotPassword = async (req, res) => {
    try {
        await solicitarRecuperacion(req.body.email);
    } catch (error) {
        // Se registra el error, pero la respuesta no cambia (evita enumerar cuentas)
        console.error("Error en recuperación de contraseña:", error);
    }

    res.json({ message: MENSAJE_RECUPERACION });
};

export const resetPassword = async (req, res) => {
    try {
        await restablecerPassword(req.body.token, req.body.password);
        res.json({ message: "Contraseña actualizada correctamente. Ya puedes iniciar sesión." });
    } catch (error) {
        if (error?.statusCode && error.statusCode < 500) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        console.error("Error al restablecer contraseña:", error);
        res.status(500).json({ message: "No se pudo restablecer la contraseña" });
    }
};
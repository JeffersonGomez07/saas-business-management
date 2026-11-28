export const validarLogin = (req, res, next) => {
    const { email, password } = req.body;

    if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
            message: "Email requerido"
        });
    }

    if (typeof password !== "string" || !password) {
        return res.status(400).json({
            message: "Password requerido"
        });
    }

    next();
};

export const validarRegistro = (req, res, next) => {
    const { name, company_name, email, password, inviteCode } = req.body;
    const hasInviteCode = typeof inviteCode === "string" && inviteCode.trim().length > 0;

    if (
        typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || !password ||
        (inviteCode !== undefined && typeof inviteCode !== "string") ||
        (typeof inviteCode === "string" && inviteCode.length > 128) ||
        (!hasInviteCode && (typeof company_name !== "string" || !company_name.trim()))
    ) {
        return res.status(400).json({
            message: "Nombre, email, contraseña y empresa o código de invitación son obligatorios"
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "La contraseña debe tener mínimo 8 caracteres"
        });
    }

    next();
};


export const validarOlvidoPassword = (req, res, next) => {
    const email = req.body?.email;

    if (
        typeof email !== "string" ||
        email.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        return res.status(400).json({ message: "Indique un correo electrónico válido" });
    }

    next();
};

export const validarRestablecerPassword = (req, res, next) => {
    const { token, password } = req.body ?? {};

    if (typeof token !== "string" || token.length < 20 || token.length > 200) {
        return res.status(400).json({ message: "El enlace es inválido o ya expiró" });
    }

    if (typeof password !== "string" || password.length < 8) {
        return res.status(400).json({
            message: "La contraseña debe tener mínimo 8 caracteres"
        });
    }

    // bcrypt solo usa los primeros 72 bytes: se rechaza en vez de truncar en silencio
    if (Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            message: "La contraseña no puede superar 72 caracteres"
        });
    }

    next();
};
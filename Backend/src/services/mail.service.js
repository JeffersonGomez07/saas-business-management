// Envío de correos. Requiere:  npm install nodemailer
// Si no hay SMTP configurado:
//   - en desarrollo: imprime el enlace en la consola del backend,
//   - en producción: falla (no se simula un envío que no ocurrió).

const escaparHtml = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);

const smtpConfigurado = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

export const enviarCorreoRecuperacion = async ({ to, nombre, enlace, minutos }) => {
  if (!smtpConfigurado()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP no configurado: no se puede enviar el correo de recuperación");
    }
    console.log(`[DEV] Enlace de recuperación para ${to}: ${enlace}`);
    return;
  }

  const { default: nodemailer } = await import("nodemailer");
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  const saludo = nombre ? `Hola ${nombre},` : "Hola,";

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: "Restablece tu contraseña de JGManager",
    text:
      `${saludo}\n\n` +
      `Recibimos una solicitud para restablecer tu contraseña. ` +
      `Usa este enlace (válido por ${minutos} minutos):\n${enlace}\n\n` +
      `Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.`,
    html:
      `<p>${escaparHtml(saludo)}</p>` +
      `<p>Recibimos una solicitud para restablecer tu contraseña de JGManager.</p>` +
      `<p><a href="${escaparHtml(enlace)}">Crear una nueva contraseña</a></p>` +
      `<p>El enlace es válido por ${minutos} minutos y solo se puede usar una vez.</p>` +
      `<p>Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.</p>`,
  });
};
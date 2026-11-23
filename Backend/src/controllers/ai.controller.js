import { AiProviderError } from "../services/ai-provider.service.js";
import { AiValidationError, aiService } from "../services/ai.service.js";

export const createAiController = (service = aiService) => async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ message: "El cuerpo de la solicitud no es válido." });
  }

  if (Object.keys(req.body).some((key) => key !== "message")) {
    return res.status(400).json({
      message: "La solicitud solo puede incluir el campo message.",
    });
  }

  if (!Number.isSafeInteger(req.user?.companyId) || req.user.companyId <= 0) {
    return res.status(401).json({ message: "La sesión no contiene una empresa válida." });
  }

  try {
    const answer = await service.responder({
      message: req.body.message,
      companyId: req.user.companyId,
    });

    return res.json({ answer });
  } catch (error) {
    if (error instanceof AiValidationError) {
      return res.status(400).json({ message: error.message });
    }

    if (error instanceof AiProviderError) {
      if (error.code === "AI_PROVIDER_NOT_CONFIGURED") {
        console.warn("JGManager AI no está configurado: define GEMINI_API_KEY en Backend/.env.");
      } else if (error.statusCode >= 500) {
        console.error("Error del proveedor JGManager AI:", error.code);
      }
      return res.status(error.statusCode).json({
        message:
          error.code === "AI_PROVIDER_NOT_CONFIGURED"
            ? "El asistente de IA no está configurado en el servidor."
            : error.code === "AI_PROVIDER_TIMEOUT"
              ? "El asistente tardó demasiado en responder. Inténtalo de nuevo."
              : "No fue posible obtener una respuesta del asistente. Inténtalo de nuevo.",
      });
    }

    console.error("Error al procesar la consulta de JGManager AI:", error);
    return res.status(500).json({
      message: "No fue posible consultar los datos del negocio.",
    });
  }
};

export const chat = createAiController();

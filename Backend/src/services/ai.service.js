import { obtenerDatosNegocio } from "./ai-data.service.js";
import { generarRespuesta } from "./ai-provider.service.js";

export const MAX_AI_MESSAGE_LENGTH = 1200;

export class AiValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "AiValidationError";
  }
}

export const validarMensaje = (message) => {
  if (typeof message !== "string") {
    throw new AiValidationError("El mensaje debe ser texto.");
  }

  const normalizedMessage = message.trim();
  if (!normalizedMessage) {
    throw new AiValidationError("Escribe una pregunta para continuar.");
  }

  if (normalizedMessage.length > MAX_AI_MESSAGE_LENGTH) {
    throw new AiValidationError(
      `El mensaje no puede superar ${MAX_AI_MESSAGE_LENGTH} caracteres.`,
    );
  }

  return normalizedMessage;
};

export const createAiService = ({
  getBusinessData = obtenerDatosNegocio,
  generateAnswer = generarRespuesta,
} = {}) => ({
  async responder({ message, companyId }) {
    const normalizedMessage = validarMensaje(message);
    if (!Number.isSafeInteger(companyId) || companyId <= 0) {
      throw new AiValidationError("La empresa autenticada no es válida.");
    }

    const businessData = await getBusinessData(companyId);
    return generateAnswer({
      message: normalizedMessage,
      businessData,
    });
  },
});

export const aiService = createAiService();

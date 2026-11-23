import api from "./api";

type AiChatResponse = {
  answer: string;
};

export const sendAiMessage = async (message: string): Promise<string> => {
  const { data } = await api.post<AiChatResponse>("/api/ai/chat", { message });
  if (typeof data.answer !== "string" || !data.answer.trim()) {
    throw new Error("El asistente devolvió una respuesta vacía.");
  }
  return data.answer;
};

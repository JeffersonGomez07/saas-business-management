import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import axios from "axios";
import {
  Bot,
  Circle,
  LoaderCircle,
  Send,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
} from "../components/ui/card";
import { Textarea } from "../components/ui/textarea";
import { sendAiMessage } from "../service/ai";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type ConnectionState = "unknown" | "connected" | "disconnected";

const suggestedQuestions = [
  "¿Cuánto vendí este mes?",
  "¿Cuál es mi producto más vendido?",
  "¿Qué productos necesitan reposición?",
  "¿Cómo se encuentra la rentabilidad de mi negocio?",
  "¿Cuántos clientes tengo registrados?",
];

const getRequestErrorMessage = (error: unknown): string => {
  if (!axios.isAxiosError<{ message?: unknown }>(error)) {
    return error instanceof Error
      ? error.message
      : "Ocurrió un error inesperado. Inténtalo de nuevo.";
  }

  const status = error.response?.status;
  const serverMessage = error.response?.data?.message;

  if (status === 400 && typeof serverMessage === "string") {
    return serverMessage;
  }
  if (status === 401) {
    return "Tu sesión ya no es válida. Inicia sesión nuevamente.";
  }
  if (status === 429) {
    return "Se alcanzó el límite de consultas. Espera un momento e inténtalo de nuevo.";
  }
  if (status && status >= 500) {
    return typeof serverMessage === "string"
      ? serverMessage
      : "El asistente no está disponible en este momento.";
  }
  if (!error.response) {
    return "No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.";
  }
  return typeof serverMessage === "string"
    ? serverMessage
    : "No se pudo enviar la pregunta.";
};

export default function AI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("unknown");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const conversationEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isSending]);

  const sendMessage = async (question: string) => {
    const message = question.trim();
    if (!message || isSending) return;

    setInput("");
    setErrorMessage(null);
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: message },
    ]);
    setIsSending(true);

    try {
      const answer = await sendAiMessage(message);
      setConnectionState("connected");
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", content: answer },
      ]);
    } catch (error) {
      const message = getRequestErrorMessage(error);
      setConnectionState(axios.isAxiosError(error) && !error.response
        ? "disconnected"
        : "connected");
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void sendMessage(input);
    }
  };

  const clearConversation = () => {
    if (isSending) return;
    setMessages([]);
    setErrorMessage(null);
    setInput("");
  };

  const connectionLabel = connectionState === "connected"
    ? "Servidor conectado"
    : connectionState === "disconnected"
      ? "Sin conexión"
      : "Conexión sin verificar";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <Bot className="size-7" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              JGManager AI
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Tu asistente inteligente para tomar mejores decisiones empresariales.
            </p>
          </div>
        </div>
        <div
          className="inline-flex w-fit items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-sm text-slate-700"
          role="status"
          aria-live="polite"
        >
          <Circle
            className={`size-2.5 fill-current ${
              connectionState === "connected"
                ? "text-green-600"
                : connectionState === "disconnected"
                  ? "text-red-600"
                  : "text-slate-400"
            }`}
            aria-hidden="true"
          />
          {connectionLabel}
        </div>
      </header>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <section
            className="max-h-[65vh] min-h-[420px] space-y-5 overflow-y-auto p-4 sm:p-6"
            aria-label="Conversación con JGManager AI"
            aria-live="polite"
            aria-relevant="additions text"
          >
            {messages.length === 0 ? (
              <div className="mx-auto flex min-h-[380px] max-w-3xl flex-col justify-center py-6">
                <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                  <Sparkles className="size-8" aria-hidden="true" />
                </div>
                <h2 className="mt-5 text-center text-xl font-semibold text-slate-900">
                  Hola, ¿en qué puedo ayudarte?
                </h2>
                <p className="mx-auto mt-2 max-w-xl text-center text-sm leading-6 text-slate-600">
                  Consulta tus ventas, rentabilidad bruta, productos con bajo inventario y clientes. Las respuestas se basan en los datos de tu empresa.
                </p>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {suggestedQuestions.map((question) => (
                    <Button
                      key={question}
                      type="button"
                      variant="outline"
                      className="h-auto min-h-12 justify-start whitespace-normal px-4 py-3 text-left"
                      disabled={isSending}
                      onClick={() => void sendMessage(question)}
                    >
                      <Sparkles className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
                      <span>{question}</span>
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {messages.map((message) => (
                  <article
                    key={message.id}
                    className={`flex items-start gap-3 ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {message.role === "assistant" && (
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                        <Bot className="size-5" aria-hidden="true" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[75%] ${
                        message.role === "user"
                          ? "rounded-tr-sm bg-blue-600 text-white"
                          : "rounded-tl-sm border bg-slate-50 text-slate-800"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                    </div>
                    {message.role === "user" && (
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                        <UserRound className="size-5" aria-hidden="true" />
                      </div>
                    )}
                  </article>
                ))}
                {isSending && (
                  <div
                    className="flex items-center gap-3 text-sm text-slate-600"
                    role="status"
                    aria-label="JGManager AI está escribiendo"
                  >
                    <div className="flex size-9 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                      <Bot className="size-5" aria-hidden="true" />
                    </div>
                    <div className="flex items-center gap-2 rounded-2xl border bg-slate-50 px-4 py-3">
                      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                      JGManager AI está analizando tus datos…
                    </div>
                  </div>
                )}
              </div>
            )}
            <div ref={conversationEndRef} />
          </section>

          <div className="space-y-3 border-t bg-white p-4 sm:p-5">
            {errorMessage && (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {errorMessage}
              </div>
            )}

            {messages.length > 0 && (
              <div className="flex flex-wrap gap-2" aria-label="Preguntas sugeridas">
                {suggestedQuestions.map((question) => (
                  <Button
                    key={question}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSending}
                    onClick={() => void sendMessage(question)}
                  >
                    {question}
                  </Button>
                ))}
              </div>
            )}

            <form className="flex items-end gap-3" onSubmit={handleSubmit}>
              <label className="sr-only" htmlFor="ai-question">
                Escribe tu pregunta
              </label>
              <Textarea
                ref={textareaRef}
                id="ai-question"
                value={input}
                maxLength={1200}
                rows={2}
                placeholder="Pregunta sobre las ventas, inventario o clientes de tu empresa…"
                className="min-h-12 max-h-40 flex-1"
                disabled={isSending}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
              />
              <Button
                type="submit"
                size="icon"
                className="size-12 shrink-0"
                aria-label="Enviar pregunta"
                disabled={isSending || !input.trim()}
              >
                {isSending
                  ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                  : <Send aria-hidden="true" />}
              </Button>
              {messages.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-12 shrink-0"
                  aria-label="Limpiar conversación"
                  title="Limpiar conversación"
                  disabled={isSending}
                  onClick={clearConversation}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              )}
            </form>
            <p className="text-xs text-slate-500">
              Enter para enviar · Shift + Enter para una nueva línea · No incluyas información personal sensible.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

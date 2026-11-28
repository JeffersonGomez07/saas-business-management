import { useState } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useNavigate } from "react-router";
import { Zap, Mail, ArrowLeft, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import api from "../service/api";

export default function RecuperarPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || enviando) return;

    setEnviando(true);
    try {
      await api.post("/api/auth/forgot-password", { email });
      // Solo se muestra el éxito cuando el servidor realmente aceptó la solicitud
      setSolicitudEnviada(true);
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message ||
            "No se pudo procesar la solicitud. Inténtalo más tarde."
        );
      } else {
        toast.error("Error inesperado. Inténtalo más tarde.");
      }
    } finally {
      setEnviando(false);
    }
  };

  if (solicitudEnviada) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8">
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>

            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Revisa tu correo
            </h2>

            <p className="text-slate-600 mb-6">
              Si <span className="font-semibold text-slate-900">{email}</span>{" "}
              está registrado, te enviamos un enlace para restablecer tu
              contraseña. El enlace expira en 1 hora.
            </p>

            <div className="w-full space-y-4">
              <p className="text-sm text-slate-600">
                ¿No lo recibiste? Revisa la carpeta de spam o{" "}
                <button
                  onClick={() => setSolicitudEnviada(false)}
                  className="text-blue-600 hover:underline font-semibold"
                >
                  intenta de nuevo
                </button>
              </p>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate("/login")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver al inicio de sesión
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-10 h-10 text-blue-600" />
            <span className="text-3xl font-bold text-slate-900">JGManager</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            ¿Olvidaste tu contraseña?
          </h2>

          <p className="text-slate-600 text-center">
            Ingresa tu correo y te enviaremos un enlace para restablecerla
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email">Correo Electrónico</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                id="email"
                type="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10"
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={enviando}>
            {enviando ? "Enviando..." : "Enviar Instrucciones"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-slate-600">
            ¿Recordaste tu contraseña?{" "}
            <button
              onClick={() => navigate("/login")}
              className="text-blue-600 hover:underline font-semibold"
            >
              Inicia sesión
            </button>
          </p>
        </div>

        <div className="mt-6 pt-6 border-t">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="w-full text-slate-600"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al inicio
          </Button>
        </div>
      </Card>
    </div>
  );
}
import { useState } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useNavigate, useSearchParams } from "react-router";
import { Zap, Lock, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import api from "../service/api";

export default function RestablecerPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 8) {
      toast.error("La contraseña debe tener mínimo 8 caracteres");
      return;
    }
    if (password !== confirmacion) {
      toast.error("Las contraseñas no coinciden");
      return;
    }

    setEnviando(true);
    try {
      await api.post("/api/auth/reset-password", { token, password });
      toast.success("Contraseña actualizada. Ya puedes iniciar sesión.");
      navigate("/login");
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message || "No se pudo restablecer la contraseña"
        );
      } else {
        toast.error("Error inesperado. Inténtalo más tarde.");
      }
    } finally {
      setEnviando(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Enlace inválido
          </h2>
          <p className="text-slate-600 mb-6">
            Este enlace no es válido o está incompleto. Solicita uno nuevo.
          </p>
          <Button className="w-full" onClick={() => navigate("/recuperar-password")}>
            Solicitar un enlace nuevo
          </Button>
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
            Crea una nueva contraseña
          </h2>
          <p className="text-slate-600 text-center">
            Elige una contraseña segura de al menos 8 caracteres
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="password">Nueva contraseña</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10"
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmacion">Confirmar contraseña</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                id="confirmacion"
                type="password"
                value={confirmacion}
                onChange={(e) => setConfirmacion(e.target.value)}
                className="pl-10"
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={enviando}>
            {enviando ? "Guardando..." : "Guardar contraseña"}
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t">
          <Button
            variant="ghost"
            onClick={() => navigate("/login")}
            className="w-full text-slate-600"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al inicio de sesión
          </Button>
        </div>
      </Card>
    </div>
  );
}
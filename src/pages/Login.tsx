import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { supabase } from "../lib/supabase";

type Props = {
  onLoginSuccess: () => void;
};

export default function Login({ onLoginSuccess }: Props) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data, error: supaError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (supaError) {
        console.warn(
          "Supabase login failed, falling back to manual token:",
          supaError.message,
        );
      }

      const token = data?.session?.access_token || password;
      localStorage.setItem("token", token);

      const res = await api.get("/auth/status", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 200 && res.data?.authenticated !== false) {
        onLoginSuccess();
        return;
      }

      setError("Invalid credentials. Please verify your Supabase user or token.");
    } catch (err: any) {
      console.error("Login error:", err);
      setError(err?.response?.data?.detail || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-100">
      <div className="glass rounded-xl p-8 w-full max-w-md">
        <h1 className="text-2xl font-semibold mb-4">Novia IA - Login</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="your@email.com"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Token / Password</label>
            <input
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="Supabase password or JWT token"
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-violet-700 transition rounded-lg py-2 font-semibold disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="text-sm text-slate-400 mt-4">
          No account yet?{" "}
          <button
            className="text-primary underline"
            type="button"
            onClick={() => navigate("/signup")}
          >
            Sign up
          </button>
        </p>
      </div>
    </div>
  );
}

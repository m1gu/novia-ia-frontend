import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { supabase } from "../lib/supabase";

export default function Signup() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanConfirm = confirm.trim();
    if (cleanPassword !== cleanConfirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error: supaError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: cleanPassword,
        options: { emailRedirectTo: undefined },
      });
      if (supaError) throw supaError;

      // Si no hay session (email confirm desactivada), hacemos signIn directo
      let token = data.session?.access_token;
      if (!token) {
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });
        if (loginError) throw loginError;
        token = loginData.session?.access_token;
      }
      if (!token) throw new Error("No session returned.");

      localStorage.setItem("token", token);
      try {
        await api.get("/auth/status", { headers: { Authorization: `Bearer ${token}` } });
      } catch (e) {
        // incluso si falla el check, seguimos al home con el token en localStorage
      }
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-100">
      <div className="glass rounded-xl p-8 w-full max-w-md">
        <h1 className="text-2xl font-semibold mb-4">Create account</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="At least 6 characters"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Confirm password</label>
            <input
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              type="password"
              placeholder="Repeat password"
              required
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-violet-700 transition rounded-lg py-2 font-semibold disabled:opacity-60"
          >
            {loading ? "Creating..." : "Sign up"}
          </button>
        </form>
        <p className="text-sm text-slate-400 mt-4">
          Already have an account?{" "}
          <button
            className="text-primary underline"
            onClick={() => navigate("/login")}
          >
            Log in
          </button>
        </p>
      </div>
    </div>
  );
}

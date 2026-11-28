import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/auth";
import AuthLayout from "../components/AuthLayout";
import { Button, ErrorBox, Field, Input } from "../components/ui";

export function Password({ label, ...rest }) {
  const [show, setShow] = useState(false);
  return <Field label={label} hint={rest.hint}>{(id) => <div className="relative"><input id={id} type={show ? "text" : "password"} className="field pr-12" {...rest} hint={undefined} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center text-muted hover:text-ink">{show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button></div>}</Field>;
}

// Only follow addresses inside this site.
export const safeFrom = (s) => (typeof s === "string" && /^\/(?!\/)/.test(s) ? s : "/dashboard");

export default function Login() {
  const { user, login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const to = safeFrom(state?.from);
  if (user) return <Navigate to={to} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try { await login(f); navigate(to, { replace: true }); } catch (err) { setError(err); setBusy(false); }
  };
  return (
    <AuthLayout title="Welcome back" text="Log in to see your portfolio.">
      <form onSubmit={submit} className="space-y-5">
        <Input label="Email" type="email" required autoFocus autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Password label="Password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {error && <ErrorBox error={error} />}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Log in</Button>
      </form>
      {import.meta.env.DEV && <Button variant="outline" size="lg" className="w-full mt-3" onClick={() => setF({ email: "demo@milkiyat.tech", password: "demo1234" })}>Fill in the demo account</Button>}
      <p className="text-center text-muted mt-8">New here? <Link to="/signup" state={state} className="link">Create an account</Link></p>
    </AuthLayout>
  );
}

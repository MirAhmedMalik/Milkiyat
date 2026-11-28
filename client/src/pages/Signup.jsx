import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/auth";
import AuthLayout from "../components/AuthLayout";
import { Button, ErrorBox, Input } from "../components/ui";
import { Password, safeFrom } from "./Login";

export default function Signup() {
  const { user, signup } = useAuth();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", referral: params.get("ref") || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const to = safeFrom(state?.from);
  if (user && !busy) return <Navigate to={to} replace />;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try { await signup({ ...f, referral: f.referral.trim() || undefined }); navigate(to, { replace: true }); } catch (err) { setError(err); setBusy(false); }
  };
  return (
    <AuthLayout title="Create your account" text="Free, and takes less than a minute.">
      <form onSubmit={submit} className="space-y-5">
        <Input label="Full name" required minLength={2} autoFocus autoComplete="name" value={f.name} onChange={up("name")} />
        <Input label="Email" type="email" required autoComplete="email" value={f.email} onChange={up("email")} />
        <Password label="Password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={f.password} onChange={up("password")} />
        <Input label="Invite code (optional)" value={f.referral} onChange={up("referral")} />
        {error && <ErrorBox error={error} />}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create account</Button>
      </form>
      <p className="text-sm text-muted mt-5">This is a demonstration platform. No real money is used. <Link to="/risk" className="link">Know the risks</Link></p>
      <p className="text-center text-muted mt-6">Already have an account? <Link to="/login" state={state} className="link">Log in</Link></p>
    </AuthLayout>
  );
}

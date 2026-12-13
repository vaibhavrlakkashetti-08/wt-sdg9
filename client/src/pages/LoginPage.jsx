import { useRef, useState } from "react";
import { ArrowRight, Code2, ShieldCheck } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/Button.jsx";
import LoadingState from "../components/LoadingState.jsx";
import PasswordField from "../components/PasswordField.jsx";
import TextField from "../components/TextField.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { getApiErrorMessage } from "../services/platformApi.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginForm({ email, password }) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = "Enter your campus email.";
  } else if (trimmedEmail.length > 254 || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password.trim()) errors.password = "Enter your password.";

  return errors;
}

export default function LoginPage() {
  const { login, user, status, error: sessionError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  if (status === "loading") {
    return <div className="w-full max-w-[440px]"><LoadingState label="Checking your session" /></div>;
  }

  if (user) {
    return <Navigate to={location.state?.from?.pathname ?? "/"} replace />;
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;

    const errors = validateLoginForm(form);
    setFieldErrors(errors);
    setFormError("");
    if (Object.keys(errors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(location.state?.from?.pathname ?? "/", { replace: true });
    } catch (requestError) {
      setFormError(getApiErrorMessage(
        requestError,
        "We couldn't reach the sign-in service. Check your connection and try again.",
      ));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section className="w-full max-w-[460px]">
      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
        <div className="border-b border-line bg-accent-soft px-6 py-6 sm:px-8">
          <div className="mb-5 grid h-11 w-11 place-items-center rounded-md bg-accent text-on-accent">
            <Code2 aria-hidden="true" className="h-6 w-6" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">Campus Open Source</p>
          <h1 className="mt-2 text-2xl font-bold leading-8 text-ink">Welcome back</h1>
          <p className="mt-1 text-sm leading-5 text-copy">
            Sign in to continue to your campus contribution workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="grid gap-5 px-6 py-6 sm:px-8 sm:py-7">
          {status === "error" && sessionError && (
            <p role="status" className="border border-warning/40 bg-warning/5 px-3 py-2.5 text-sm text-ink">
              We couldn&apos;t verify an existing session. You can still try signing in.
            </p>
          )}
          {formError && (
            <p role="alert" className="border border-danger/30 bg-danger/5 px-3 py-2.5 text-sm text-danger">
              {formError}
            </p>
          )}

          <TextField
            label="Campus email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={form.email}
            onChange={(event) => updateField("email", event.target.value)}
            required
            maxLength={254}
            error={fieldErrors.email}
          />
          <PasswordField
            label="Password"
            value={form.password}
            onChange={(event) => updateField("password", event.target.value)}
            autoComplete="current-password"
            error={fieldErrors.password}
          />

          <Button
            type="submit"
            size="lg"
            loading={submitting}
            disabled={submitting}
            endIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
            className="mt-1 w-full"
          >
            Sign in
          </Button>

          <div className="flex items-start gap-2 border-t border-line pt-4 text-xs leading-5 text-muted">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <p>Your password is handled securely and is never stored in this browser.</p>
          </div>
        </form>
      </div>

      <p className="mt-5 text-center text-sm text-copy">
        New to Campus Open Source?{" "}
        <Link to="/register" className="font-semibold text-accent no-underline hover:underline">
          Create an account
        </Link>
      </p>
    </section>
  );
}

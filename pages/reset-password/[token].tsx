import * as React from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, AlertCircle, Check, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";

// Password strength helpers
function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: "", color: "" };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-destructive" };
  if (score <= 2) return { score: 2, label: "Fair", color: "bg-warning" };
  if (score <= 3) return { score: 3, label: "Good", color: "bg-primary" };
  return { score: 4, label: "Strong", color: "bg-success" };
}

const passwordRules = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "One number", test: (p: string) => /[0-9]/.test(p) },
];

export default function ResetPasswordPage() {
  const router = useRouter();
  const token = router.query.token as string | undefined;
  const email = router.query.email as string | undefined;

  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [touched, setTouched] = React.useState({ password: false, confirm: false });

  const strength = getPasswordStrength(password);
  const passwordError = touched.password && password && password.length < 8
    ? "Password must be at least 8 characters"
    : null;
  const confirmError = touched.confirm && confirm && confirm !== password
    ? "Passwords don't match"
    : null;

  const isValid = password.length >= 8 && confirm === password;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ password: true, confirm: true });
    if (!isValid || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || "Reset failed. Please request a new link.");
        return;
      }
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  }

  // Missing params guard
  if (router.isReady && (!token || !email)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-sm space-y-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 mx-auto">
            <AlertCircle className="size-6 text-destructive" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight font-heading">Invalid reset link</h1>
            <p className="text-sm text-muted-foreground">
              This reset link is missing required parameters or has expired.
            </p>
          </div>
          <Link
            href="/forgot-password"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
          >
            Request a new link
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6 py-12">
      <motion.div
        className="w-full max-w-sm"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
            <ShieldCheck className="size-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold">LeadFlow</span>
        </div>

        <AnimatePresence mode="wait">
          {done ? (
            <motion.div
              key="success"
              className="space-y-5"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <CheckCircle2 className="size-6 text-success" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-tight font-heading">Password updated</h1>
                <p className="text-sm text-muted-foreground">
                  Your password has been successfully reset. You can now sign in with your new password.
                </p>
              </div>
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
              >
                Sign in to your account
                <ArrowRight className="size-4" />
              </Link>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              className="space-y-5"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-tight font-heading">Set a new password</h1>
                {email && (
                  <p className="text-sm text-muted-foreground">
                    For <strong className="text-foreground">{email}</strong>
                  </p>
                )}
              </div>

              <form onSubmit={onSubmit} className="space-y-4" noValidate>
                {/* New password */}
                <div className="space-y-1.5">
                  <label htmlFor="password" className="block text-xs font-medium text-foreground">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                      placeholder="••••••••"
                      className={`w-full rounded-md border bg-background px-3 py-2.5 pr-10 text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring transition-shadow ${
                        passwordError ? "border-destructive focus:ring-destructive/30" : ""
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  <AnimatePresence>
                    {passwordError && (
                      <motion.p
                        className="flex items-center gap-1 text-xs text-destructive"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <AlertCircle className="size-3 shrink-0" />
                        {passwordError}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  {/* Strength meter */}
                  {password.length > 0 && (
                    <motion.div
                      className="space-y-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <div className="flex items-center gap-1.5">
                        <div className="flex flex-1 gap-1">
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                                strength.score >= level ? strength.color : "bg-muted"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-muted-foreground w-12 text-right">
                          {strength.label}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {passwordRules.map(({ label, test }) => (
                          <div key={label} className="flex items-center gap-1.5">
                            <div className={`flex h-3.5 w-3.5 items-center justify-center rounded-full transition-colors ${
                              test(password) ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"
                            }`}>
                              <Check className="size-2.5" />
                            </div>
                            <span className={`text-[11px] transition-colors ${
                              test(password) ? "text-foreground" : "text-muted-foreground"
                            }`}>
                              {label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Confirm password */}
                <div className="space-y-1.5">
                  <label htmlFor="confirm" className="block text-xs font-medium text-foreground">
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="confirm"
                      type={showConfirm ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
                      placeholder="••••••••"
                      className={`w-full rounded-md border bg-background px-3 py-2.5 pr-10 text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring transition-shadow ${
                        confirmError ? "border-destructive focus:ring-destructive/30" : ""
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                      aria-label={showConfirm ? "Hide password" : "Show password"}
                    >
                      {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  <AnimatePresence>
                    {confirmError && (
                      <motion.p
                        className="flex items-center gap-1 text-xs text-destructive"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <AlertCircle className="size-3 shrink-0" />
                        {confirmError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                {/* Server error */}
                <AnimatePresence>
                  {errorMessage && (
                    <motion.div
                      className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                    >
                      <AlertCircle className="size-4 shrink-0 text-destructive mt-0.5" />
                      <p className="text-xs text-destructive">{errorMessage}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={submitting || !isValid}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                >
                  {submitting ? (
                    <>
                      <span className="size-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Updating…
                    </>
                  ) : (
                    <>
                      Update password
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CarFront,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  User,
  X,
} from 'lucide-react';
import { authApi } from '../services/api';
import type { AuthUser, Role } from '../types/cab';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: (auth: AuthUser) => void;
}

const EMAIL_FORMAT_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export default function AuthModal({
  isOpen,
  initialMode,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [forgotStep, setForgotStep] = useState<'email' | 'otp' | 'password'>('email');
  const [role, setRole] = useState<Role>('ROLE_RIDER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetForgotState = () => {
    setForgotStep('email');
    setOtp('');
    setResetToken('');
    setResendCooldown(0);
  };

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      resetForgotState();
      setError(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSendOtp = async () => {
    setError(null);
    setSuccessMsg(null);
    const cleanEmail = email.trim();
    if (!EMAIL_FORMAT_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.sendForgotPasswordOtp(cleanEmail);
      setForgotStep('otp');
      setOtp('');
      setResendCooldown(30);
      setSuccessMsg(
        res?.message || `OTP sent to ${cleanEmail}. Check your inbox (or Spam folder).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (mode === 'forgot') {
      const cleanEmail = email.trim();

      if (forgotStep === 'email') {
        await handleSendOtp();
        return;
      }

      if (forgotStep === 'otp') {
        const cleanOtp = otp.trim();
        if (!/^\d{6}$/.test(cleanOtp)) {
          setError('Enter the 6-digit numeric OTP sent to your email.');
          return;
        }
        setLoading(true);
        try {
          const res = await authApi.verifyForgotPasswordOtp(cleanEmail, cleanOtp);
          setResetToken(res.resetToken);
          setForgotStep('password');
          setPassword('');
          setConfirmPassword('');
          setSuccessMsg(res?.message || 'Email verified. Set your new password below.');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Invalid or expired OTP.');
        } finally {
          setLoading(false);
        }
        return;
      }

      if (password.trim().length < 4) {
        setError('New password must be at least 4 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('New password and confirmation do not match.');
        return;
      }

      setLoading(true);
      try {
        const res = await authApi.resetPassword({
          email: cleanEmail,
          resetToken,
          newPassword: password,
        });
        setPassword('');
        setConfirmPassword('');
        resetForgotState();
        setMode('login');
        setSuccessMsg(
          res?.message || 'Password updated. Sign in with your new password.'
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reset password.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Full name is required.');
        return;
      }
      if (!EMAIL_FORMAT_REGEX.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (!phoneNumber.trim() || phoneNumber.trim().length < 7) {
        setError('Please enter a valid phone number.');
        return;
      }
      if (role === 'ROLE_DRIVER' && !vehicleDetails.trim()) {
        setError('Vehicle details (model and plate number) are required for drivers.');
        return;
      }
    }

    setLoading(true);
    try {
      const auth =
        mode === 'login'
          ? await authApi.login(email.trim(), password)
          : await authApi.register({
              name: name.trim(),
              email: email.trim(),
              password,
              phoneNumber: phoneNumber.trim(),
              role,
              vehicleDetails: role === 'ROLE_DRIVER' ? vehicleDetails.trim() : undefined,
            });
      onSuccess(auth);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const forgotSubtitle =
    forgotStep === 'email'
      ? 'Enter your registered email address to receive a 6-digit verification code.'
      : forgotStep === 'otp'
        ? `Enter the 6-digit OTP sent to ${email.trim()}.`
        : 'Create a strong new password for your Book Easy account.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#141418] p-6 text-zinc-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  resetForgotState();
                  setError(null);
                  setSuccessMsg(null);
                  setPassword('');
                  setConfirmPassword('');
                }}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to login</span>
              </button>
            )}
            <h2 id="auth-modal-title" className="text-xl font-semibold tracking-tight text-white">
              {mode === 'login'
                ? 'Sign in to Book Easy'
                : mode === 'register'
                  ? 'Create your account'
                  : 'Reset your password'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              {mode === 'login'
                ? 'Access live ride tracking, history, or your driver hub.'
                : mode === 'register'
                  ? 'Sign up as a rider or register as a driver.'
                  : forgotSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode switch */}
        {mode !== 'forgot' && (
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[#0B0B0D] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'login'
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'register'
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Forgot-password 3-step indicator */}
        {mode === 'forgot' && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { id: 'email', label: '1. Email' },
              { id: 'otp', label: '2. OTP' },
              { id: 'password', label: '3. Password' },
            ].map((step) => {
              const active = forgotStep === step.id;
              const completed =
                (step.id === 'email' && forgotStep !== 'email') ||
                (step.id === 'otp' && forgotStep === 'password');
              return (
                <div
                  key={step.id}
                  className={`rounded-md border px-2.5 py-1.5 text-center text-xs font-medium ${
                    active
                      ? 'border-white/50 bg-white/10 text-white'
                      : completed
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-white/10 bg-[#0B0B0D] text-zinc-500'
                  }`}
                >
                  {step.label}
                </div>
              );
            })}
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <span className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Account type
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('ROLE_RIDER')}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      role === 'ROLE_RIDER'
                        ? 'border-white bg-white/10 text-white'
                        : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <User className="h-4 w-4 shrink-0" />
                    <span>Rider</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('ROLE_DRIVER')}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      role === 'ROLE_DRIVER'
                        ? 'border-white bg-white/10 text-white'
                        : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <CarFront className="h-4 w-4 shrink-0" />
                    <span>Driver</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  required
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                />
              </div>
            </>
          )}

          {(mode !== 'forgot' || forgotStep === 'email') && (
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                {mode === 'forgot' ? 'Registered email address' : 'Email address'}
              </label>
              <div className="relative">
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'forgot' && forgotStep === 'otp' && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="auth-otp" className="block text-xs font-medium text-zinc-300">
                  6-digit Email OTP
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep('email');
                    setOtp('');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
                >
                  Change email
                </button>
              </div>
              <input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit code"
                required
                className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-center text-base font-semibold tracking-[0.35em] text-white placeholder:tracking-normal placeholder:font-normal placeholder:text-sm placeholder:text-zinc-500 focus:border-white/50 focus:outline-none tabular-nums"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  Expires in 5 minutes
                </span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleSendOtp}
                  className="font-medium text-sky-400 hover:text-sky-300 disabled:text-zinc-500 disabled:cursor-not-allowed transition-colors"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-phone" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Phone number
              </label>
              <input
                id="auth-phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="9876543210"
                required
                className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none tabular-nums"
              />
            </div>
          )}

          {(mode !== 'forgot' || forgotStep === 'password') && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-300">
                  {mode === 'forgot' ? 'New password' : 'Password'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      resetForgotState();
                      setError(null);
                      setSuccessMsg(null);
                      setPassword('');
                      setConfirmPassword('');
                    }}
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'forgot' ? 'Enter new password' : 'Enter password'}
                required
                className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
              />
            </div>
          )}

          {mode === 'forgot' && forgotStep === 'password' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Confirm new password
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
                className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && role === 'ROLE_DRIVER' && (
            <div>
              <label htmlFor="auth-vehicle" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Vehicle model &amp; plate number
              </label>
              <input
                id="auth-vehicle"
                type="text"
                value={vehicleDetails}
                onChange={(e) => setVehicleDetails(e.target.value)}
                placeholder="Swift Dzire · DL 01 AB 1234"
                required
                className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === 'forgot' && forgotStep === 'otp' ? (
              <KeyRound className="h-4 w-4" />
            ) : null}
            <span>
              {mode === 'login'
                ? 'Login'
                : mode === 'register'
                  ? 'Create account'
                  : forgotStep === 'email'
                    ? 'Send OTP to email'
                    : forgotStep === 'otp'
                      ? 'Verify OTP'
                      : 'Update password'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
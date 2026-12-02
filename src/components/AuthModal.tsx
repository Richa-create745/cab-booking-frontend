import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CarFront,
  CheckCircle2,
  Loader2,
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

export default function AuthModal({
  isOpen,
  initialMode,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [role, setRole] = useState<Role>('ROLE_RIDER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (mode === 'forgot') {
      if (!email.trim() || !phoneNumber.trim()) {
        setError('Enter your registered email and phone number.');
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
          email: email.trim(),
          phoneNumber: phoneNumber.trim(),
          newPassword: password,
        });
        setPassword('');
        setConfirmPassword('');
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
                  : 'Verify your registered email and phone number to set a new password.'}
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

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Email address
            </label>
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

          {(mode === 'register' || mode === 'forgot') && (
            <div>
              <label htmlFor="auth-phone" className="block text-xs font-medium text-zinc-300 mb-1.5">
                {mode === 'forgot' ? 'Registered phone number' : 'Phone number'}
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

          {mode === 'forgot' && (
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
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === 'login'
                ? 'Login'
                : mode === 'register'
                  ? 'Create account'
                  : 'Update password'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
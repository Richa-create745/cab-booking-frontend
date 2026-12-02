import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  LogOut,
  Pencil,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { driversApi, paymentsApi, reviewsApi, ridesApi, usersApi } from '../services/api';
import type { AuthUser, PaymentMethod, Ride } from '../types/cab';

const PROFILE_AVATAR_PATH = '/src/assets/images/profile_avatar_cartoon_1795963884831.jpg';

interface MyRidesPageProps {
  auth: AuthUser;
  onBookNew: () => void;
}

export function MyRidesPage({ auth, onBookNew }: MyRidesPageProps) {
  const [rides, setRides] = useState<Ride[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyRideId, setBusyRideId] = useState<number | null>(null);

  const loadRides = useCallback(async () => {
    setLoading(true);
    try {
      const data = await usersApi.getRides(auth.id);
      setRides(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load ride history.');
    } finally {
      setLoading(false);
    }
  }, [auth.id]);

  useEffect(() => {
    loadRides();
  }, [loadRides]);

  const filtered = rides.filter((r) => {
    if (filter === 'ALL') return true;
    return r.status === filter;
  });

  const handleQuickPay = async (rideId: number, method: PaymentMethod) => {
    setBusyRideId(rideId);
    setError(null);
    try {
      await paymentsApi.process(rideId, method);
      await loadRides();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    } finally {
      setBusyRideId(null);
    }
  };

  const handleQuickReview = async (rideId: number, rating: number) => {
    setBusyRideId(rideId);
    setError(null);
    try {
      await reviewsApi.create(rideId, rating, '');
      await loadRides();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setBusyRideId(null);
    }
  };

  const handleDeleteRide = async (rideId: number) => {
    setBusyRideId(rideId);
    setError(null);
    try {
      await ridesApi.deleteRide(rideId);
      setRides((prev) => prev.filter((r) => r.id !== rideId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete ride from history.');
    } finally {
      setBusyRideId(null);
    }
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            My rides
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Your booking history, trip distances, payment receipts, and ratings.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#141418] p-1">
          {(['ALL', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab ? 'bg-white text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab === 'COMPLETED' ? 'Completed' : 'Cancelled'}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading your rides...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#141418] p-8 text-center">
          <p className="text-sm text-zinc-300">No rides found in this view.</p>
          <button
            type="button"
            onClick={onBookNew}
            className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
          >
            Book a ride
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ride) => (
            <div
              key={ride.id}
              className="rounded-xl border border-white/10 bg-[#141418] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-zinc-400">
                    Ride #{ride.id} · {ride.vehicleType || 'CAB'}
                    {ride.distanceKm ? ` · ${ride.distanceKm.toFixed(2)} km` : ''} · {ride.status}
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-white">
                    {ride.pickupLocation}
                  </p>
                  <p className="mt-0.5 text-sm text-zinc-400">
                    → {ride.dropOffLocation}
                  </p>
                  {ride.driver && (
                    <p className="mt-2 text-xs text-zinc-400">
                      Driver: {ride.driver.name} · {ride.driver.vehicleDetails}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="font-mono text-lg font-semibold text-white tabular-nums">
                    ₹{ride.fare}
                  </p>
                  {ride.payment && (
                    <p className="mt-1 font-mono text-[11px] text-emerald-400">
                      {ride.payment.paymentMethod} · {ride.payment.transactionId}
                    </p>
                  )}
                  {(ride.status === 'COMPLETED' || ride.status === 'CANCELLED') && (
                    <button
                      type="button"
                      disabled={busyRideId === ride.id}
                      onClick={() => handleDeleteRide(ride.id)}
                      className="mt-2 inline-flex items-center gap-1 rounded-md border border-rose-500/30 px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/15 disabled:opacity-50 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              {ride.status === 'COMPLETED' && (!ride.payment || !ride.review) && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                  {!ride.payment ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-400">Pay pending fare:</span>
                      {(['UPI', 'CASH', 'CARD'] as PaymentMethod[]).map((method) => (
                        <button
                          key={method}
                          type="button"
                          disabled={busyRideId === ride.id}
                          onClick={() => handleQuickPay(ride.id, method)}
                          className="rounded-md border border-white/20 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/10"
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-emerald-400">Paid</span>
                  )}

                  {!ride.review && (
                    <div className="flex items-center gap-1">
                      <span className="mr-1 text-xs text-zinc-400">Rate:</span>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          disabled={busyRideId === ride.id}
                          onClick={() => handleQuickReview(ride.id, s)}
                          aria-label={`Rate ${s} stars`}
                          className="p-0.5 text-zinc-500 hover:text-amber-400"
                        >
                          <Star className="h-4 w-4" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

interface PaymentsPageProps {
  auth: AuthUser;
}

export function PaymentsPage({ auth }: PaymentsPageProps) {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    usersApi
      .getRides(auth.id)
      .then((data) => setRides(data.filter((r) => r.payment)))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load payments.'))
      .finally(() => setLoading(false));
  }, [auth.id]);

  const totalSpent = rides.reduce((sum, r) => sum + (r.payment?.amount || 0), 0);

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Payments &amp; receipts
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Completed transactions recorded on your Book Easy trips.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-zinc-400">Total paid</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">
            ₹{totalSpent.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading receipts...</span>
        </div>
      ) : rides.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#141418] p-8 text-center text-sm text-zinc-400">
          No completed payments yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#141418]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-zinc-400">
                <th className="px-4 py-3 font-medium">Transaction ID</th>
                <th className="px-4 py-3 font-medium">Trip</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rides.map((ride) => (
                <tr key={ride.id}>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                    {ride.payment?.transactionId}
                  </td>
                  <td className="px-4 py-3 text-zinc-200">
                    <p className="max-w-sm truncate">{ride.pickupLocation}</p>
                    <p className="max-w-sm truncate text-xs text-zinc-400">
                      → {ride.dropOffLocation}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-300">
                    {ride.payment?.paymentMethod}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-white tabular-nums">
                    ₹{ride.payment?.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface ProfilePageProps {
  auth: AuthUser;
  onProfileUpdated: (updated: { name: string; email: string }) => void;
  onLogout: () => void;
  onAccountDeleted: () => void;
}

export function ProfilePage({
  auth,
  onProfileUpdated,
  onLogout,
  onAccountDeleted,
}: ProfilePageProps) {
  const isDriver = auth.role === 'ROLE_DRIVER';
  const [name, setName] = useState(auth.name);
  const [email, setEmail] = useState(auth.email);
  const [phone, setPhone] = useState('');
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [editingField, setEditingField] = useState<
    null | 'name' | 'phone' | 'email' | 'password' | 'vehicle'
  >(null);
  const [draftValue, setDraftValue] = useState('');
  const [draftConfirmPassword, setDraftConfirmPassword] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const load = isDriver ? driversApi.getById(auth.id) : usersApi.getById(auth.id);
    load
      .then((profile) => {
        setName(profile.name);
        setEmail(profile.email);
        setPhone(profile.phnNumber || '');
        if ('vehicleDetails' in profile) {
          setVehicleDetails(profile.vehicleDetails || '');
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load profile.'))
      .finally(() => setLoading(false));
  }, [auth.id, isDriver]);

  const startEdit = (
    field: 'name' | 'phone' | 'email' | 'password' | 'vehicle',
    currentVal = ''
  ) => {
    setEditingField(field);
    setDraftValue(currentVal);
    setDraftConfirmPassword('');
    setError(null);
    setSavedMsg(null);
  };

  const cancelEdit = () => {
    setEditingField(null);
    setDraftValue('');
    setDraftConfirmPassword('');
  };

  const saveField = async (field: 'name' | 'phone' | 'email' | 'password' | 'vehicle') => {
    const trimmed = draftValue.trim();
    setError(null);
    setSavedMsg(null);

    if (field === 'name' && !trimmed) {
      setError('Name cannot be empty.');
      return;
    }
    if (field === 'phone' && trimmed.length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (field === 'email' && (!trimmed || !trimmed.includes('@'))) {
      setError('Please enter a valid email address.');
      return;
    }
    if (field === 'vehicle' && !trimmed) {
      setError('Vehicle details cannot be empty.');
      return;
    }
    if (field === 'password') {
      if (trimmed.length < 4) {
        setError('New password must be at least 4 characters.');
        return;
      }
      if (draftValue !== draftConfirmPassword) {
        setError('New password and confirmation do not match.');
        return;
      }
    }

    const nextName = field === 'name' ? trimmed : name;
    const nextEmail = field === 'email' ? trimmed : email;
    const nextPhone = field === 'phone' ? trimmed : phone;
    const nextVehicle = field === 'vehicle' ? trimmed : vehicleDetails;
    const nextPassword = field === 'password' ? draftValue : undefined;

    setSaving(true);
    try {
      if (isDriver) {
        const updated = await driversApi.update(auth.id, {
          name: nextName,
          email: nextEmail,
          phnNumber: nextPhone,
          vehicleDetails: nextVehicle,
          password: nextPassword,
        });
        setName(updated.name || nextName);
        setEmail(updated.email || nextEmail);
        setPhone(updated.phnNumber || nextPhone);
        setVehicleDetails(updated.vehicleDetails || nextVehicle);
        onProfileUpdated({
          name: updated.name || nextName,
          email: updated.email || nextEmail,
        });
      } else {
        const updated = await usersApi.update(auth.id, {
          name: nextName,
          email: nextEmail,
          phnNumber: nextPhone,
          password: nextPassword,
        });
        setName(updated.name || nextName);
        setEmail(updated.email || nextEmail);
        setPhone(updated.phnNumber || nextPhone);
        onProfileUpdated({
          name: updated.name || nextName,
          email: updated.email || nextEmail,
        });
      }

      setEditingField(null);
      setDraftValue('');
      setDraftConfirmPassword('');
      setSavedMsg(
        field === 'password'
          ? 'Password updated.'
          : field === 'email'
            ? 'Email updated.'
            : field === 'phone'
              ? 'Phone number updated.'
              : field === 'vehicle'
                ? 'Vehicle details updated.'
                : 'Name updated.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const initials = (name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Profile
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {isDriver ? 'Driver account' : 'Rider account'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Log out</span>
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {savedMsg && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{savedMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading profile...</span>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top Identity Card: Circular Avatar + Name + Phone with Pencil Edit */}
          <div className="rounded-xl border border-white/10 bg-[#141418] p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-white/20 bg-[#0B0B0D]">
                {!avatarFailed ? (
                  <img
                    src={PROFILE_AVATAR_PATH}
                    alt={`${name}'s profile avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#5E7493]">
                    <svg
                      viewBox="0 0 80 80"
                      className="h-full w-full"
                      aria-label={`${name} avatar (${initials})`}
                    >
                      <rect width="80" height="80" fill="#5E7493" />
                      <circle cx="40" cy="31" r="14" fill="#F4C7A1" />
                      <path
                        d="M26 29c0-10 6-16 14-16s14 6 14 16c-3-4-7-6-14-6s-11 2-14 6z"
                        fill="#4B3621"
                      />
                      <circle cx="35" cy="31" r="1.8" fill="#1F2937" />
                      <circle cx="45" cy="31" r="1.8" fill="#1F2937" />
                      <path
                        d="M35 37c2.5 2.5 7.5 2.5 10 0"
                        fill="none"
                        stroke="#1F2937"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path
                        d="M17 76c2-15 11-23 23-23s21 8 23 23z"
                        fill="#2F6F4E"
                      />
                    </svg>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                {editingField === 'name' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      placeholder="Full name"
                      className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#0B0B0D] px-3 py-1.5 text-sm text-white focus:border-white/50 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveField('name')}
                      aria-label="Save name"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={cancelEdit}
                      aria-label="Cancel name edit"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:bg-white/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="truncate text-xl font-semibold tracking-tight text-white">
                      {name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => startEdit('name', name)}
                      aria-label="Edit name"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-white/25 hover:bg-white/5 hover:text-white transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {editingField === 'phone' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="tel"
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      placeholder="Phone number"
                      className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#0B0B0D] px-3 py-1.5 font-mono text-sm text-white tabular-nums focus:border-white/50 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveField('phone')}
                      aria-label="Save phone number"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={cancelEdit}
                      aria-label="Cancel phone edit"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:bg-white/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-sm text-zinc-300 tabular-nums">
                      {phone || 'No phone number'}
                    </p>
                    <button
                      type="button"
                      onClick={() => startEdit('phone', phone)}
                      aria-label="Edit phone number"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-white/25 hover:bg-white/5 hover:text-white transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Account Details Card */}
          <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#141418]">
            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-zinc-400">Email address</p>
                  {editingField === 'email' ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input
                        type="email"
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        placeholder="you@example.com"
                        className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#0B0B0D] px-3 py-2 text-sm text-white focus:border-white/50 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => saveField('email')}
                        className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                      >
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={cancelEdit}
                        className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <p className="mt-1 truncate text-sm font-medium text-white">{email}</p>
                  )}
                </div>
                {editingField !== 'email' && (
                  <button
                    type="button"
                    onClick={() => startEdit('email', email)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Change</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-zinc-400">Password</p>
                  {editingField === 'password' ? (
                    <div className="mt-2 space-y-2.5">
                      <input
                        type="password"
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        placeholder="New password"
                        className="w-full rounded-lg border border-white/20 bg-[#0B0B0D] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                      />
                      <input
                        type="password"
                        value={draftConfirmPassword}
                        onChange={(e) => setDraftConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full rounded-lg border border-white/20 bg-[#0B0B0D] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => saveField('password')}
                          className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                        >
                          {saving ? 'Updating...' : 'Update password'}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={cancelEdit}
                          className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 font-mono text-sm tracking-widest text-zinc-300">
                      ••••••••••••
                    </p>
                  )}
                </div>
                {editingField !== 'password' && (
                  <button
                    type="button"
                    onClick={() => startEdit('password', '')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Change</span>
                  </button>
                )}
              </div>
            </div>

            {isDriver && (
              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-400">Vehicle details</p>
                    {editingField === 'vehicle' ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={draftValue}
                          onChange={(e) => setDraftValue(e.target.value)}
                          placeholder="Swift Dzire · DL 01 AB 1234"
                          className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#0B0B0D] px-3 py-2 text-sm text-white focus:border-white/50 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => saveField('vehicle')}
                          className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                        >
                          {saving ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={cancelEdit}
                          className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-sm font-medium text-white">
                        {vehicleDetails || 'Not provided'}
                      </p>
                    )}
                  </div>
                  {editingField !== 'vehicle' && (
                    <button
                      type="button"
                      onClick={() => startEdit('vehicle', vehicleDetails)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Delete Account Card */}
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-6">
            <h2 className="text-sm font-semibold text-rose-200">Delete account</h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Permanently remove your {isDriver ? 'driver' : 'rider'} profile and associated ride records. This cannot be undone.
            </p>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(true);
                  setError(null);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete account</span>
              </button>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    setDeleting(true);
                    setError(null);
                    try {
                      if (isDriver) {
                        await driversApi.deleteAccount(auth.id);
                      } else {
                        await usersApi.deleteAccount(auth.id);
                      }
                      onAccountDeleted();
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : 'Unable to delete account.'
                      );
                      setDeleting(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Confirm permanent delete</span>
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
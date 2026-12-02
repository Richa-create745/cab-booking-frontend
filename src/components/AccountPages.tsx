import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Star } from 'lucide-react';
import { driversApi, paymentsApi, reviewsApi, usersApi } from '../services/api';
import type { AuthUser, PaymentMethod, Ride } from '../types/cab';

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
  onProfileUpdated: (name: string) => void;
}

export function ProfilePage({ auth, onProfileUpdated }: ProfilePageProps) {
  const isDriver = auth.role === 'ROLE_DRIVER';
  const [name, setName] = useState(auth.name);
  const [email, setEmail] = useState(auth.email);
  const [phone, setPhone] = useState('');
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      if (isDriver) {
        const updated = await driversApi.update(auth.id, {
          name: name.trim(),
          phnNumber: phone.trim(),
          vehicleDetails: vehicleDetails.trim(),
          password: password.trim() || undefined,
        });
        onProfileUpdated(updated.name);
      } else {
        const updated = await usersApi.update(auth.id, {
          name: name.trim(),
          phnNumber: phone.trim(),
          password: password.trim() || undefined,
        });
        onProfileUpdated(updated.name);
      }
      setPassword('');
      setSavedMsg('Profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        Profile
      </h1>
      <p className="mt-1 text-sm text-zinc-400">
        {isDriver ? 'Driver account settings' : 'Rider account settings'} · {email}
      </p>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {savedMsg && (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{savedMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="mt-6 flex items-center gap-2 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading profile...</span>
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="mt-6 space-y-4 rounded-xl border border-white/10 bg-[#141418] p-6"
        >
          <div>
            <label htmlFor="prof-name" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white focus:border-white/50 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Phone number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-white/50 focus:outline-none"
            />
          </div>

          {isDriver && (
            <div>
              <label htmlFor="prof-vehicle" className="mb-1.5 block text-xs font-medium text-zinc-300">
                Vehicle details
              </label>
              <input
                id="prof-vehicle"
                type="text"
                value={vehicleDetails}
                onChange={(e) => setVehicleDetails(e.target.value)}
                required
                className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white focus:border-white/50 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="prof-password" className="mb-1.5 block text-xs font-medium text-zinc-300">
              New password (leave blank to keep current)
            </label>
            <input
              id="prof-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Save changes</span>
          </button>
        </form>
      )}
    </section>
  );
}

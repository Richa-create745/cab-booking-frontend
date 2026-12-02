import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Power,
  RefreshCw,
  Star,
} from 'lucide-react';
import { driversApi, ridesApi } from '../services/api';
import type { AuthUser, DriverProfile, Ride } from '../types/cab';
import RideMap from './RideMap';

interface DriverHubProps {
  auth: AuthUser;
}

export default function DriverHub({ auth }: DriverHubProps) {
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [driverRides, setDriverRides] = useState<Ride[]>([]);
  const [availableRides, setAvailableRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isOnline = Boolean(driver?.isAvailable ?? driver?.available);

  const activeTrip = driverRides.find(
    (r) => r.status === 'ACCEPTED' || r.status === 'ONGOING'
  ) || null;

  const loadData = useCallback(async () => {
    try {
      const [profile, rides] = await Promise.all([
        driversApi.getById(auth.id),
        driversApi.getRides(auth.id),
      ]);
      setDriver(profile);
      setDriverRides(rides);

      const currentlyOnline = Boolean(profile.isAvailable ?? profile.available);
      const hasActive = rides.some((r) => r.status === 'ACCEPTED' || r.status === 'ONGOING');
      if (currentlyOnline && !hasActive) {
        const openRides = await ridesApi.getAvailable();
        setAvailableRides(openRides);
      } else {
        setAvailableRides([]);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load driver workspace.');
    } finally {
      setLoading(false);
    }
  }, [auth.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll incoming requests every 4 seconds when driver is online and idle
  useEffect(() => {
    if (!isOnline || activeTrip) return;
    const interval = setInterval(() => {
      ridesApi
        .getAvailable()
        .then((rides) => setAvailableRides(rides))
        .catch(() => {});
    }, 4000);
    return () => clearInterval(interval);
  }, [isOnline, activeTrip]);

  // Periodically refresh driver trips so new rider payments and reviews appear automatically
  useEffect(() => {
    const interval = setInterval(() => {
      driversApi
        .getRides(auth.id)
        .then((rides) => setDriverRides(rides))
        .catch(() => {});
    }, 6000);
    return () => clearInterval(interval);
  }, [auth.id]);

  const handleToggleAvailability = async () => {
    setToggling(true);
    setError(null);
    try {
      const updated = await driversApi.toggleAvailability(auth.id);
      setDriver(updated);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change availability.');
    } finally {
      setToggling(false);
    }
  };

  const handleAccept = async (rideId: number) => {
    setActionLoadingId(rideId);
    setError(null);
    try {
      await ridesApi.accept(rideId);
      setOtpInput('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to accept ride.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleStart = async (rideId: number) => {
    if (!otpInput.trim()) {
      setError('Enter the 4-digit OTP from the rider before starting.');
      return;
    }
    setActionLoadingId(rideId);
    setError(null);
    try {
      await ridesApi.start(rideId, otpInput.trim());
      setOtpInput('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start ride.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleComplete = async (rideId: number) => {
    setActionLoadingId(rideId);
    setError(null);
    try {
      await ridesApi.complete(rideId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete ride.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancel = async (rideId: number) => {
    setActionLoadingId(rideId);
    setError(null);
    try {
      await ridesApi.cancel(rideId, 'Cancelled by driver before pickup');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel ride.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const completedRides = driverRides.filter((r) => r.status === 'COMPLETED');
  const totalEarnings = completedRides.reduce((sum, r) => sum + (r.fare || 0), 0);
  const reviewedRides = driverRides.filter((r) => Boolean(r.review));
  const avgRating =
    reviewedRides.length > 0
      ? (
          reviewedRides.reduce((sum, r) => sum + (r.review?.rating || 0), 0) /
          reviewedRides.length
        ).toFixed(1)
      : null;

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading driver hub...</span>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Online Toggle */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Driver Hub
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {driver?.name || auth.name} · {driver?.vehicleDetails || 'Registered vehicle'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleToggleAvailability}
            disabled={toggling || Boolean(activeTrip)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
              isOnline
                ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                : 'border border-white/20 bg-transparent text-zinc-200 hover:bg-white/10'
            }`}
          >
            {toggling ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Power className="h-4 w-4" />
            )}
            <span>{isOnline ? 'Online · Accepting rides' : 'Offline · Go online'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Strip */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#141418] p-5">
          <p className="text-xs text-zinc-400">Availability status</p>
          <p className="mt-1.5 text-xl font-semibold text-white">
            {activeTrip ? 'On active trip' : isOnline ? 'Online' : 'Offline'}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#141418] p-5">
          <p className="text-xs text-zinc-400">Completed trips</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-white tabular-nums">
            {completedRides.length}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#141418] p-5">
          <p className="text-xs text-zinc-400">Total earnings</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-white tabular-nums">
            ₹{totalEarnings.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#141418] p-5">
          <p className="text-xs text-zinc-400">Driver rating</p>
          <div className="mt-1.5 flex items-center gap-2">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            <span className="font-mono text-xl font-semibold text-white tabular-nums">
              {avgRating ? `${avgRating} / 5` : 'No reviews'}
            </span>
            {reviewedRides.length > 0 && (
              <span className="text-xs text-zinc-400">({reviewedRides.length})</span>
            )}
          </div>
        </div>
      </div>

      {/* Active Trip Control OR Available Requests */}
      {activeTrip ? (
        <div className="mb-10 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#141418] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs text-zinc-400">
                  Ride #{activeTrip.id} · {activeTrip.vehicleType || 'CAB'}
                  {activeTrip.distanceKm ? ` · ${activeTrip.distanceKm.toFixed(2)} km` : ''}
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                  ₹{activeTrip.fare}
                </p>
              </div>
              <span className="text-sm font-semibold text-sky-400">{activeTrip.status}</span>
            </div>

            {activeTrip.rider && (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-zinc-400">Passenger</p>
                  <p className="text-base font-semibold text-white">{activeTrip.rider.name}</p>
                </div>
                {activeTrip.rider.phnNumber && (
                  <a
                    href={`tel:${activeTrip.rider.phnNumber}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap shrink-0"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Call rider</span>
                  </a>
                )}
              </div>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                <p className="text-zinc-200">{activeTrip.pickupLocation}</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <p className="text-zinc-200">{activeTrip.dropOffLocation}</p>
              </div>
            </div>

            {activeTrip.status === 'ACCEPTED' && (
              <div className="space-y-3 border-t border-white/10 pt-4">
                <label htmlFor="driver-otp-input" className="block text-xs font-medium text-zinc-300">
                  Enter 4-digit rider OTP to start trip
                </label>
                <input
                  id="driver-otp-input"
                  type="text"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="0000"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-white placeholder:text-zinc-600 focus:border-white/50 focus:outline-none tabular-nums"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleStart(activeTrip.id)}
                    disabled={actionLoadingId === activeTrip.id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                  >
                    {actionLoadingId === activeTrip.id && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Start trip</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancel(activeTrip.id)}
                    disabled={actionLoadingId === activeTrip.id}
                    className="rounded-lg border border-rose-500/30 px-4 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/10"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {activeTrip.status === 'ONGOING' && (
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => handleComplete(activeTrip.id)}
                  disabled={actionLoadingId === activeTrip.id}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {actionLoadingId === activeTrip.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Complete trip</span>
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            <RideMap
              pickup={
                activeTrip.pickupLat && activeTrip.pickupLng
                  ? {
                      label: activeTrip.pickupLocation,
                      lat: activeTrip.pickupLat,
                      lng: activeTrip.pickupLng,
                    }
                  : null
              }
              drop={
                activeTrip.dropLat && activeTrip.dropLng
                  ? {
                      label: activeTrip.dropOffLocation,
                      lat: activeTrip.dropLat,
                      lng: activeTrip.dropLng,
                    }
                  : null
              }
              activePinMode={null}
              className="h-[340px] lg:h-[460px]"
            />
          </div>
        </div>
      ) : (
        <div className="mb-10">
          <h2 className="mb-4 text-lg font-semibold text-white">
            Available ride requests
          </h2>

          {!isOnline ? (
            <div className="rounded-xl border border-white/10 bg-[#141418] p-8 text-center">
              <p className="text-sm text-zinc-300">
                You are currently offline. Switch to Online above to receive live ride requests.
              </p>
            </div>
          ) : availableRides.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#141418] p-8 text-center">
              <p className="text-sm text-zinc-400">
                No open requests right now. Checking automatically every 4 seconds.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {availableRides.map((ride) => (
                <div
                  key={ride.id}
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#141418] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-zinc-400">
                        Ride #{ride.id} · {ride.vehicleType || 'CAB'}
                        {ride.distanceKm ? ` · ${ride.distanceKm.toFixed(2)} km` : ''}
                      </span>
                      <span className="font-mono text-lg font-semibold text-white tabular-nums">
                        ₹{ride.fare}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-sm">
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                        <p className="text-zinc-200">{ride.pickupLocation}</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                        <p className="text-zinc-200">{ride.dropOffLocation}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAccept(ride.id)}
                    disabled={actionLoadingId === ride.id}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                  >
                    {actionLoadingId === ride.id && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Accept ride</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Rider Reviews Section */}
      <div className="mb-10">
        <h2 className="mb-4 text-lg font-semibold text-white">Rider reviews</h2>
        {reviewedRides.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#141418] p-6 text-sm text-zinc-400">
            No rider reviews received yet. Ratings submitted after completed trips appear here automatically.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reviewedRides.map((ride) => {
              const feedbackText = ride.review?.feedback || ride.review?.comment;
              return (
                <div
                  key={ride.id}
                  className="rounded-xl border border-white/10 bg-[#141418] p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-zinc-400">
                      Ride #{ride.id}
                      {ride.rider?.name ? ` · ${ride.rider.name}` : ''}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= (ride.review?.rating || 0)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {feedbackText ? (
                    <p className="text-sm text-zinc-200">&ldquo;{feedbackText}&rdquo;</p>
                  ) : (
                    <p className="text-xs text-zinc-500">Rated {ride.review?.rating}/5 without written comment</p>
                  )}
                  <p className="truncate text-xs text-zinc-500">
                    {ride.pickupLocation} → {ride.dropOffLocation}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Driver Trip History */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">Trip history</h2>
        {driverRides.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#141418] p-6 text-sm text-zinc-400">
            No trips recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#141418]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-zinc-400">
                  <th className="px-4 py-3 font-medium">Trip</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Vehicle</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Rating</th>
                  <th className="px-4 py-3 text-right font-medium">Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {driverRides.map((ride) => (
                  <tr key={ride.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs text-zinc-400 tabular-nums">
                      #{ride.id}
                    </td>
                    <td className="px-4 py-3 text-zinc-200">
                      <p className="max-w-md truncate">{ride.pickupLocation}</p>
                      <p className="max-w-md truncate text-xs text-zinc-400">
                        → {ride.dropOffLocation}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-300">
                      {ride.vehicleType || 'CAB'}
                      {ride.distanceKm ? ` · ${ride.distanceKm.toFixed(1)} km` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-200">
                      {ride.status}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-300">
                      {ride.review ? (
                        <span className="inline-flex items-center gap-1 font-mono text-amber-300">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span>{ride.review.rating}/5</span>
                        </span>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-white tabular-nums">
                      ₹{ride.fare}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
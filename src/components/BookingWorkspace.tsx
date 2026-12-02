import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Banknote,
  Bike,
  Car,
  CheckCircle2,
  Compass,
  CreditCard,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Smartphone,
  Star,
  Truck,
} from 'lucide-react';
import { geocodeApi, paymentsApi, reviewsApi, ridesApi } from '../services/api';
import type {
  AuthUser,
  FareEstimateResponse,
  LocationPoint,
  PaymentMethod,
  Ride,
  VehicleType,
} from '../types/cab';
import RideMap from './RideMap';

interface BookingWorkspaceProps {
  auth: AuthUser | null;
  activeRide: Ride | null;
  onActiveRideChange: (ride: Ride | null) => void;
  onRequireAuth: () => void;
  onRideArchived: () => void;
}

const CANCEL_REASONS = [
  'Driver taking too long',
  'Changed my plans',
  'Entered wrong pickup or drop location',
  'Found another ride',
];

const VEHICLE_META: {
  type: VehicleType;
  label: string;
  subtitle: string;
  icon: typeof Car;
}[] = [
  { type: 'BIKE', label: 'Bike', subtitle: 'Fast solo commute', icon: Bike },
  { type: 'AUTO', label: 'Auto', subtitle: 'Open-air city short hop', icon: Truck },
  { type: 'CAB', label: 'Cab', subtitle: 'AC sedan up to 4 seats', icon: Car },
];

export default function BookingWorkspace({
  auth,
  activeRide,
  onActiveRideChange,
  onRequireAuth,
  onRideArchived,
}: BookingWorkspaceProps) {
  const [pickupQuery, setPickupQuery] = useState('');
  const [dropQuery, setDropQuery] = useState('');
  const [pickupPoint, setPickupPoint] = useState<LocationPoint | null>(null);
  const [dropPoint, setDropPoint] = useState<LocationPoint | null>(null);

  const [pickupSuggestions, setPickupSuggestions] = useState<LocationPoint[]>([]);
  const [dropSuggestions, setDropSuggestions] = useState<LocationPoint[]>([]);
  const [searchingPickup, setSearchingPickup] = useState(false);
  const [searchingDrop, setSearchingDrop] = useState(false);

  const [pinMode, setPinMode] = useState<'pickup' | 'drop' | null>('pickup');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('CAB');

  const [estimate, setEstimate] = useState<FareEstimateResponse | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cancel modal state
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [cancelling, setCancelling] = useState(false);

  // Post-ride payment & review state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiMode, setUpiMode] = useState<'GPay' | 'PhonePe' | 'Paytm' | 'UPI ID'>('GPay');
  const [upiId, setUpiId] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [paying, setPaying] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // Debounced Nominatim search for Pickup
  useEffect(() => {
    if (pickupPoint && pickupQuery === pickupPoint.label) {
      setPickupSuggestions([]);
      return;
    }
    const trimmed = pickupQuery.trim();
    if (trimmed.length < 3) {
      setPickupSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingPickup(true);
      try {
        const results = await geocodeApi.searchPlaces(trimmed);
        setPickupSuggestions(results);
      } catch {
        setPickupSuggestions([]);
      } finally {
        setSearchingPickup(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [pickupQuery, pickupPoint]);

  // Debounced Nominatim search for Drop-off
  useEffect(() => {
    if (dropPoint && dropQuery === dropPoint.label) {
      setDropSuggestions([]);
      return;
    }
    const trimmed = dropQuery.trim();
    if (trimmed.length < 3) {
      setDropSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingDrop(true);
      try {
        const results = await geocodeApi.searchPlaces(trimmed);
        setDropSuggestions(results);
      } catch {
        setDropSuggestions([]);
      } finally {
        setSearchingDrop(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [dropQuery, dropPoint]);

  // Fetch dynamic distance & fare estimate from Spring Boot whenever both points are selected
  useEffect(() => {
    if (!pickupPoint || !dropPoint) {
      setEstimate(null);
      return;
    }
    let cancelled = false;
    setEstimating(true);
    setError(null);

    ridesApi
      .estimate(pickupPoint.lat, pickupPoint.lng, dropPoint.lat, dropPoint.lng)
      .then((res) => {
        if (!cancelled) setEstimate(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setEstimate(null);
          setError(err instanceof Error ? err.message : 'Unable to calculate fare estimate.');
        }
      })
      .finally(() => {
        if (!cancelled) setEstimating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pickupPoint, dropPoint]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const loc = await geocodeApi.reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        setPickupPoint(loc);
        setPickupQuery(loc.label);
        setPickupSuggestions([]);
        if (!dropPoint) setPinMode('drop');
      },
      () => {
        setError('Unable to get your current GPS location. Enter an address or tap the map.');
      }
    );
  };

  const handleMapSelect = async (lat: number, lng: number) => {
    const loc = await geocodeApi.reverseGeocode(lat, lng);
    if (pinMode === 'pickup') {
      setPickupPoint(loc);
      setPickupQuery(loc.label);
      setPickupSuggestions([]);
      setPinMode('drop');
    } else if (pinMode === 'drop') {
      setDropPoint(loc);
      setDropQuery(loc.label);
      setDropSuggestions([]);
      setPinMode(null);
    }
  };

  const handleSwapLocations = () => {
    const prevPickup = pickupPoint;
    const prevPickupText = pickupQuery;
    setPickupPoint(dropPoint);
    setPickupQuery(dropQuery);
    setDropPoint(prevPickup);
    setDropQuery(prevPickupText);
  };

  const handleBookRide = async () => {
    setError(null);
    if (!auth) {
      onRequireAuth();
      return;
    }
    if (auth.role === 'ROLE_DRIVER') {
      setError('You are signed in as a Driver. Switch to a Rider account to book a trip.');
      return;
    }
    if (!pickupPoint || !dropPoint) {
      setError('Select both pickup and drop-off locations from suggestions or the map.');
      return;
    }

    setBookingLoading(true);
    try {
      const ride = await ridesApi.requestRide({
        pickupLocation: pickupPoint.label,
        dropOffLocation: dropPoint.label,
        pickupLat: pickupPoint.lat,
        pickupLng: pickupPoint.lng,
        dropLat: dropPoint.lat,
        dropLng: dropPoint.lng,
        vehicleType: selectedVehicle,
      });
      onActiveRideChange(ride);
      setShowCancelForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not book ride.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelRide = async () => {
    if (!activeRide) return;
    setCancelling(true);
    setError(null);
    try {
      await ridesApi.cancel(activeRide.id, cancelReason);
      setShowCancelForm(false);
      onActiveRideChange(null);
      onRideArchived();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel ride.');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayRide = async () => {
    if (!activeRide) return;
    setError(null);

    if (paymentMethod === 'UPI' && upiMode === 'UPI ID') {
      const cleanUpi = upiId.trim();
      if (!cleanUpi || !cleanUpi.includes('@')) {
        setError('Please enter a valid UPI ID (e.g. name@okaxis).');
        return;
      }
    }

    if (paymentMethod === 'CARD') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (!cardName.trim()) {
        setError('Please enter the cardholder name.');
        return;
      }
      if (digits.length < 13 || digits.length > 19 || !/^\d+$/.test(digits)) {
        setError('Please enter a valid 13–19 digit card number.');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        setError('Please enter card expiry in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
    }

    setPaying(true);
    try {
      const payment = await paymentsApi.process(activeRide.id, paymentMethod);
      onActiveRideChange({ ...activeRide, payment });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    } finally {
      setPaying(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!activeRide) return;
    setReviewing(true);
    setError(null);
    try {
      const review = await reviewsApi.create(activeRide.id, rating, comment.trim());
      onActiveRideChange({ ...activeRide, review });
      setComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit review.');
    } finally {
      setReviewing(false);
    }
  };

  const mapPickup: LocationPoint | null = activeRide?.pickupLat && activeRide?.pickupLng
    ? { label: activeRide.pickupLocation, lat: activeRide.pickupLat, lng: activeRide.pickupLng }
    : pickupPoint;

  const mapDrop: LocationPoint | null = activeRide?.dropLat && activeRide?.dropLng
    ? { label: activeRide.dropOffLocation, lat: activeRide.dropLat, lng: activeRide.dropLng }
    : dropPoint;

  const activeSteps: { key: Ride['status']; label: string }[] = [
    { key: 'REQUESTED', label: 'Finding driver' },
    { key: 'ACCEPTED', label: 'Driver arriving' },
    { key: 'ONGOING', label: 'On trip' },
    { key: 'COMPLETED', label: 'Completed' },
  ];

  const currentStepIndex = activeRide
    ? activeSteps.findIndex((s) => s.key === activeRide.status)
    : -1;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {activeRide ? 'Live trip status' : 'Book your ride'}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {activeRide
              ? `Ride #${activeRide.id} · Dynamic distance fare and OTP-verified pickup`
              : 'Pick locations by address search or directly on the map to calculate live distance and fare.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left column: Booking form or Active Trip Card */}
        <div className="lg:col-span-5">
          {!activeRide ? (
            <div className="rounded-xl border border-white/10 bg-[#141418] p-5 sm:p-6">
              {/* Pickup Input */}
              <div className="relative">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="pickup-input" className="text-xs font-medium text-zinc-300">
                    Pickup location (A)
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>Use GPS</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPinMode(pinMode === 'pickup' ? null : 'pickup')}
                      className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                        pinMode === 'pickup' ? 'text-white underline' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {pinMode === 'pickup' ? 'Picking on map' : 'Pick on map'}
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-white" />
                  <input
                    id="pickup-input"
                    type="text"
                    value={pickupQuery}
                    onChange={(e) => {
                      setPickupQuery(e.target.value);
                      setPickupPoint(null);
                    }}
                    placeholder="Search pickup street, metro, or landmark"
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] py-2.5 pl-9 pr-9 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                  />
                  {searchingPickup && (
                    <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-zinc-400" />
                  )}
                </div>

                {pickupSuggestions.length > 0 && (
                  <ul className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-white/15 bg-[#18181D] shadow-xl">
                    {pickupSuggestions.map((item, idx) => (
                      <li key={`${item.lat}-${item.lng}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setPickupPoint(item);
                            setPickupQuery(item.label);
                            setPickupSuggestions([]);
                            if (!dropPoint) setPinMode('drop');
                          }}
                          className="w-full border-b border-white/5 px-3.5 py-2.5 text-left text-xs text-zinc-200 hover:bg-white/10 last:border-b-0"
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Swap button */}
              <div className="my-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleSwapLocations}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:bg-white/5 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                  <span>Swap A / B</span>
                </button>
              </div>

              {/* Drop-off Input */}
              <div className="relative">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="drop-input" className="text-xs font-medium text-zinc-300">
                    Drop-off location (B)
                  </label>
                  <button
                    type="button"
                    onClick={() => setPinMode(pinMode === 'drop' ? null : 'drop')}
                    className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                      pinMode === 'drop' ? 'text-sky-400 underline' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {pinMode === 'drop' ? 'Picking on map' : 'Pick on map'}
                  </button>
                </div>
                <div className="relative">
                  <Navigation className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-sky-400" />
                  <input
                    id="drop-input"
                    type="text"
                    value={dropQuery}
                    onChange={(e) => {
                      setDropQuery(e.target.value);
                      setDropPoint(null);
                    }}
                    placeholder="Search destination address"
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] py-2.5 pl-9 pr-9 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                  />
                  {searchingDrop && (
                    <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-zinc-400" />
                  )}
                </div>

                {dropSuggestions.length > 0 && (
                  <ul className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-white/15 bg-[#18181D] shadow-xl">
                    {dropSuggestions.map((item, idx) => (
                      <li key={`${item.lat}-${item.lng}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setDropPoint(item);
                            setDropQuery(item.label);
                            setDropSuggestions([]);
                            setPinMode(null);
                          }}
                          className="w-full border-b border-white/5 px-3.5 py-2.5 text-left text-xs text-zinc-200 hover:bg-white/10 last:border-b-0"
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Distance & Surge Summary */}
              <div className="mt-5 border-t border-white/10 pt-4">
                {estimating ? (
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Calculating real distance and live fares...</span>
                  </div>
                ) : estimate ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300 tabular-nums">
                    <span className="font-mono font-semibold text-white">
                      {estimate.distanceKm.toFixed(2)} km
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Est. {estimate.estimatedMinutes} mins</span>
                    {estimate.surgeMultiplier > 1 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300">
                          {estimate.surgeMultiplier}x demand pricing active
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">
                    Choose both A and B to see live distance and vehicle fares.
                  </p>
                )}
              </div>

              {/* Vehicle Selector */}
              <div className="mt-4 space-y-2.5">
                {VEHICLE_META.map(({ type, label, subtitle, icon: Icon }) => {
                  const active = selectedVehicle === type;
                  const price = estimate?.fares?.[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedVehicle(type)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                        active
                          ? 'border-white bg-white/10 text-white'
                          : 'border-white/10 bg-[#0B0B0D] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className="h-5 w-5 shrink-0 text-zinc-200" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{label}</p>
                          <p className="truncate text-xs text-zinc-400">{subtitle}</p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-semibold text-white tabular-nums whitespace-nowrap shrink-0">
                        {price !== undefined ? `₹${price}` : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleBookRide}
                disabled={bookingLoading || estimating || !pickupPoint || !dropPoint || !estimate}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                {bookingLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {auth
                    ? estimate
                      ? `Confirm ${selectedVehicle} · ₹${estimate.fares[selectedVehicle]}`
                      : 'Confirm ride'
                    : 'Login to confirm ride'}
                </span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#141418] p-5 sm:p-6 space-y-5">
              {/* Header & Route */}
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs text-zinc-400">
                    {activeRide.vehicleType || 'CAB'}
                    {activeRide.distanceKm ? ` · ${activeRide.distanceKm.toFixed(2)} km` : ''}
                    {activeRide.estimatedMinutes ? ` · ~${activeRide.estimatedMinutes} min` : ''}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                    ₹{activeRide.fare}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-zinc-400">Status</p>
                  <p className="mt-0.5 text-sm font-semibold text-sky-400">{activeRide.status}</p>
                </div>
              </div>

              {/* 4-Stage Stepper */}
              <div className="grid grid-cols-4 gap-2">
                {activeSteps.map((step, index) => {
                  const done = index <= currentStepIndex;
                  return (
                    <div key={step.key} className="space-y-1.5">
                      <div
                        className={`h-1.5 w-full rounded-full ${
                          done ? 'bg-white' : 'bg-white/10'
                        }`}
                      />
                      <p
                        className={`text-[11px] leading-tight ${
                          done ? 'font-medium text-white' : 'text-zinc-500'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Pickup & Drop summary */}
              <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                  <p className="text-zinc-200">{activeRide.pickupLocation}</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <p className="text-zinc-200">{activeRide.dropOffLocation}</p>
                </div>
              </div>

              {/* Driver Assigned + 4-digit OTP */}
              {activeRide.driver && (
                <div className="border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-zinc-400">Assigned driver</p>
                      <p className="mt-0.5 text-base font-semibold text-white">
                        {activeRide.driver.name}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {activeRide.driver.vehicleDetails}
                      </p>
                    </div>
                    {activeRide.driver.phnNumber && (
                      <a
                        href={`tel:${activeRide.driver.phnNumber}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>Call</span>
                      </a>
                    )}
                  </div>

                  {activeRide.status === 'ACCEPTED' && activeRide.otp && (
                    <div className="mt-4 flex items-center justify-between rounded-lg border border-sky-400/30 bg-sky-500/10 px-4 py-3">
                      <div className="flex items-center gap-2 text-xs text-sky-200">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
                        <span>Share this start OTP with your driver</span>
                      </div>
                      <span className="font-mono text-lg font-bold tracking-widest text-white tabular-nums">
                        {activeRide.otp}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Cancel Section (Only REQUESTED or ACCEPTED) */}
              {(activeRide.status === 'REQUESTED' || activeRide.status === 'ACCEPTED') && (
                <div className="border-t border-white/10 pt-4">
                  {!showCancelForm ? (
                    <button
                      type="button"
                      onClick={() => setShowCancelForm(true)}
                      className="w-full rounded-lg border border-rose-500/30 px-4 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/10 transition-colors"
                    >
                      Cancel ride
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <label htmlFor="cancel-reason" className="block text-xs font-medium text-zinc-300">
                        Select cancellation reason
                      </label>
                      <select
                        id="cancel-reason"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3 py-2 text-sm text-white focus:border-white/50 focus:outline-none"
                      >
                        {CANCEL_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCancelRide}
                          disabled={cancelling}
                          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                        >
                          {cancelling && <Loader2 className="h-4 w-4 animate-spin" />}
                          <span>Confirm cancel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCancelForm(false)}
                          className="rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:bg-white/10"
                        >
                          Keep ride
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Post-ride Payment & Rating when COMPLETED */}
              {activeRide.status === 'COMPLETED' && (
                <div className="space-y-5 border-t border-white/10 pt-4">
                  {!activeRide.payment ? (
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-white">Complete payment</p>
                      <div className="grid grid-cols-3 gap-2">
                        {([
                          { method: 'UPI' as PaymentMethod, icon: Smartphone },
                          { method: 'CASH' as PaymentMethod, icon: Banknote },
                          { method: 'CARD' as PaymentMethod, icon: CreditCard },
                        ]).map(({ method, icon: Icon }) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => {
                              setPaymentMethod(method);
                              setError(null);
                            }}
                            className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition-colors ${
                              paymentMethod === method
                                ? 'border-white bg-white text-zinc-950'
                                : 'border-white/15 text-zinc-300 hover:bg-white/5'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{method}</span>
                          </button>
                        ))}
                      </div>

                      {paymentMethod === 'UPI' && (
                        <div className="space-y-3 rounded-lg border border-white/10 bg-[#0B0B0D] p-3.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-400">Select UPI app or enter ID</span>
                            <span className="font-mono text-zinc-300">bookeasy@upi</span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(['GPay', 'PhonePe', 'Paytm', 'UPI ID'] as const).map((app) => (
                              <button
                                key={app}
                                type="button"
                                onClick={() => {
                                  setUpiMode(app);
                                  setError(null);
                                }}
                                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                                  upiMode === app
                                    ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                                    : 'border-white/10 text-zinc-400 hover:text-white'
                                }`}
                              >
                                {app}
                              </button>
                            ))}
                          </div>
                          {upiMode === 'UPI ID' ? (
                            <input
                              type="text"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              placeholder="Enter your UPI ID (e.g. name@okaxis)"
                              className="w-full rounded-lg border border-white/15 bg-[#141418] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                            />
                          ) : (
                            <p className="text-xs text-zinc-400">
                              Proceed to authorize ₹{activeRide.fare} payment using {upiMode}.
                            </p>
                          )}
                        </div>
                      )}

                      {paymentMethod === 'CASH' && (
                        <div className="space-y-1.5 rounded-lg border border-white/10 bg-[#0B0B0D] p-3.5 text-xs">
                          <p className="font-medium text-white">
                            Pay ₹{activeRide.fare} cash directly to{' '}
                            {activeRide.driver?.name || 'your driver'}
                          </p>
                          <p className="text-zinc-400">
                            Hand over the exact fare and tap confirm below to generate your cash receipt.
                          </p>
                        </div>
                      )}

                      {paymentMethod === 'CARD' && (
                        <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0B0B0D] p-3.5">
                          <input
                            type="text"
                            value={cardName}
                            onChange={(e) => setCardName(e.target.value)}
                            placeholder="Cardholder name"
                            className="w-full rounded-lg border border-white/15 bg-[#141418] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={cardNumber}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                              const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                              setCardNumber(formatted);
                            }}
                            placeholder="Card number (16 digits)"
                            className="w-full rounded-lg border border-white/15 bg-[#141418] px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cardExpiry}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                const formatted =
                                  digits.length > 2
                                    ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                                    : digits;
                                setCardExpiry(formatted);
                              }}
                              placeholder="MM/YY"
                              className="w-full rounded-lg border border-white/15 bg-[#141418] px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                            />
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={4}
                              value={cardCvv}
                              onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                              placeholder="CVV"
                              className="w-full rounded-lg border border-white/15 bg-[#141418] px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handlePayRide}
                        disabled={paying}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
                      >
                        {paying && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>
                          {paymentMethod === 'CASH'
                            ? `Confirm ₹${activeRide.fare} Cash Payment`
                            : paymentMethod === 'UPI'
                              ? `Pay ₹${activeRide.fare} via ${upiMode === 'UPI ID' ? 'UPI' : upiMode}`
                              : `Pay ₹${activeRide.fare} via Card`}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <div>
                        <p className="font-semibold">
                          Paid ₹{activeRide.payment.amount} · {activeRide.payment.paymentMethod}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-emerald-300">
                          {activeRide.payment.transactionId}
                        </p>
                      </div>
                    </div>
                  )}

                  {!activeRide.review ? (
                    <div className="space-y-3 border-t border-white/10 pt-4">
                      <p className="text-sm font-semibold text-white">Rate your trip</p>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            aria-label={`Rate ${star} stars`}
                            className="p-1 text-amber-400 hover:scale-110 transition-transform"
                          >
                            <Star
                              className={`h-6 w-6 ${
                                star <= rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={2}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Optional feedback about your driver or ride"
                        className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSubmitReview}
                        disabled={reviewing}
                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60"
                      >
                        {reviewing && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Submit review</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-400">
                      Reviewed {activeRide.review.rating}/5 stars
                      {(activeRide.review.feedback || activeRide.review.comment)
                        ? ` · "${activeRide.review.feedback || activeRide.review.comment}"`
                        : ''}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPickupPoint(null);
                      setPickupQuery('');
                      setDropPoint(null);
                      setDropQuery('');
                      setEstimate(null);
                      setPinMode('pickup');
                      setPaymentMethod('UPI');
                      setUpiMode('GPay');
                      setUpiId('');
                      setCardName('');
                      setCardNumber('');
                      setCardExpiry('');
                      setCardCvv('');
                      onActiveRideChange(null);
                      onRideArchived();
                    }}
                    className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
                  >
                    Book another ride
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column: Interactive Leaflet OpenStreetMap */}
        <div className="lg:col-span-7">
          <RideMap
            pickup={mapPickup}
            drop={mapDrop}
            activePinMode={!activeRide ? pinMode : null}
            onMapSelect={handleMapSelect}
            className="h-[360px] lg:h-[560px]"
          />
        </div>
      </div>
    </section>
  );
}
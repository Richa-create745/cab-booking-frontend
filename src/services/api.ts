import type {
  AuthUser,
  DriverProfile,
  FareEstimateResponse,
  LocationPoint,
  PaymentMethod,
  PaymentRecord,
  ReviewRecord,
  Ride,
  Role,
  UserProfile,
  VehicleType,
} from '../types/cab';

const API_URL_STORAGE_KEY = 'bookeasy_api_url';
const AUTH_STORAGE_KEY = 'bookeasy_auth';

export function getApiBaseUrl(): string {
  const saved = localStorage.getItem(API_URL_STORAGE_KEY);
  if (saved && saved.trim()) {
    return saved.trim().replace(/\/+$/, '');
  }
  const envUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  return 'http://localhost:8080/api';
}

export function setApiBaseUrl(url: string): void {
  const clean = url.trim().replace(/\/+$/, '');
  if (!clean) {
    localStorage.removeItem(API_URL_STORAGE_KEY);
  } else {
    localStorage.setItem(API_URL_STORAGE_KEY, clean);
  }
}

export function getStoredAuth(): AuthUser | null {
  try {
    let raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        sessionStorage.setItem(AUTH_STORAGE_KEY, raw);
      }
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed?.token || !parsed?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredAuth(auth: AuthUser | null): void {
  if (!auth) {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } else {
    const serialized = JSON.stringify(auth);
    sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
    localStorage.setItem(AUTH_STORAGE_KEY, serialized);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth = false, headers = {}, ...rest } = options;
  const auth = getStoredAuth();
  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  if (!skipAuth && auth?.token) {
    finalHeaders.Authorization = `Bearer ${auth.token}`;
  }

  let res: Response;
  const baseUrl = getApiBaseUrl();
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...rest,
      headers: finalHeaders,
    });
  } catch {
    throw new ApiError(
      `Cannot reach backend at ${baseUrl}. Make sure Spring Boot is running and accessible.`,
      0
    );
  }

  if (res.status === 204) {
    return null as T;
  }

  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const msg =
      (data && typeof data.message === 'string' && data.message) ||
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return data as unknown as T;
}

export const authApi = {
  login(email: string, password: string): Promise<AuthUser> {
    return request<AuthUser>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
  },

  register(payload: {
    name: string;
    email: string;
    password: string;
    phoneNumber: string;
    role: Role;
    vehicleDetails?: string;
  }): Promise<AuthUser> {
    return request<AuthUser>('/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    });
  },

  sendForgotPasswordOtp(email: string): Promise<{ message?: string }> {
    return request<{ message?: string }>('/auth/forgot-password/send-otp', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email }),
    });
  },

  verifyForgotPasswordOtp(
    email: string,
    otp: string
  ): Promise<{ resetToken: string; message?: string }> {
    return request<{ resetToken: string; message?: string }>(
      '/auth/forgot-password/verify-otp',
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email, otp }),
      }
    );
  },

  resetPassword(payload: {
    email: string;
    resetToken: string;
    newPassword: string;
  }): Promise<{ message?: string }> {
    return request<{ message?: string }>('/auth/reset-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    });
  },
};

export const ridesApi = {
  estimate(
    pickupLat: number,
    pickupLng: number,
    dropLat: number,
    dropLng: number
  ): Promise<FareEstimateResponse> {
    const params = new URLSearchParams({
      pickupLat: String(pickupLat),
      pickupLng: String(pickupLng),
      dropLat: String(dropLat),
      dropLng: String(dropLng),
    });
    return request<FareEstimateResponse>(`/rides/estimate?${params.toString()}`, {
      method: 'GET',
      skipAuth: true,
    });
  },

  requestRide(payload: {
    pickupLocation: string;
    dropOffLocation: string;
    pickupLat: number;
    pickupLng: number;
    dropLat: number;
    dropLng: number;
    vehicleType: VehicleType;
  }): Promise<Ride> {
    return request<Ride>('/rides/request', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getById(rideId: number): Promise<Ride> {
    return request<Ride>(`/rides/${rideId}`, { method: 'GET' });
  },

  getAvailable(): Promise<Ride[]> {
    return request<Ride[]>('/rides/available', { method: 'GET' });
  },

  accept(rideId: number): Promise<Ride> {
    return request<Ride>(`/rides/${rideId}/accept`, {
      method: 'PUT',
      body: JSON.stringify({}),
    });
  },

  start(rideId: number, otp: string): Promise<Ride> {
    return request<Ride>(`/rides/${rideId}/start`, {
      method: 'PUT',
      body: JSON.stringify({ otp }),
    });
  },

  complete(rideId: number): Promise<Ride> {
    return request<Ride>(`/rides/${rideId}/complete`, {
      method: 'PUT',
    });
  },

  cancel(rideId: number, reason: string): Promise<Ride> {
    return request<Ride>(`/rides/${rideId}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    });
  },

  deleteRide(rideId: number): Promise<void> {
    return request<void>(`/rides/${rideId}`, { method: 'DELETE' });
  },
};

export const usersApi = {
  getById(userId: number): Promise<UserProfile> {
    return request<UserProfile>(`/users/${userId}`, { method: 'GET' });
  },

  update(
    userId: number,
    payload: { name?: string; email?: string; phnNumber?: string; password?: string }
  ): Promise<UserProfile> {
    return request<UserProfile>(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getRides(userId: number): Promise<Ride[]> {
    return request<Ride[]>(`/users/${userId}/rides`, { method: 'GET' });
  },

  getActiveRide(userId: number): Promise<Ride | null> {
    return request<Ride | null>(`/users/${userId}/rides/active`, { method: 'GET' });
  },

  deleteAccount(userId: number): Promise<void> {
    return request<void>(`/users/${userId}`, { method: 'DELETE' });
  },
};

export const driversApi = {
  getById(driverId: number): Promise<DriverProfile> {
    return request<DriverProfile>(`/drivers/${driverId}`, { method: 'GET' });
  },

  update(
    driverId: number,
    payload: {
      name?: string;
      email?: string;
      phnNumber?: string;
      vehicleDetails?: string;
      password?: string;
    }
  ): Promise<DriverProfile> {
    return request<DriverProfile>(`/drivers/${driverId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  toggleAvailability(driverId: number): Promise<DriverProfile> {
    return request<DriverProfile>(`/drivers/${driverId}/toggle-availability`, {
      method: 'PUT',
    });
  },

  getRides(driverId: number): Promise<Ride[]> {
    return request<Ride[]>(`/drivers/${driverId}/rides`, { method: 'GET' });
  },

  deleteAccount(driverId: number): Promise<void> {
    return request<void>(`/drivers/${driverId}`, { method: 'DELETE' });
  },
};

export const paymentsApi = {
  process(rideId: number, paymentMethod: PaymentMethod): Promise<PaymentRecord> {
    return request<PaymentRecord>('/payments/process', {
      method: 'POST',
      body: JSON.stringify({ rideId, paymentMethod }),
    });
  },
};

export const reviewsApi = {
  create(rideId: number, rating: number, comment: string): Promise<ReviewRecord> {
    return request<ReviewRecord>('/reviews/create', {
      method: 'POST',
      body: JSON.stringify({ rideId, rating, comment, feedback: comment }),
    });
  },
};

interface NominatimItem {
  display_name: string;
  lat: string;
  lon: string;
}

export const geocodeApi = {
  async searchPlaces(query: string): Promise<LocationPoint[]> {
    const trimmed = query.trim();
    if (trimmed.length < 3) return [];
    const params = new URLSearchParams({
      format: 'json',
      q: trimmed,
      limit: '5',
      addressdetails: '1',
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const items = (await res.json()) as NominatimItem[];
    return items.map((item) => ({
      label: item.display_name,
      lat: Number(item.lat),
      lng: Number(item.lon),
    }));
  },

  async reverseGeocode(lat: number, lng: number): Promise<LocationPoint> {
    const fallback: LocationPoint = {
      label: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      lat,
      lng,
    };
    try {
      const params = new URLSearchParams({
        format: 'json',
        lat: String(lat),
        lon: String(lng),
      });
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return fallback;
      const data = (await res.json()) as { display_name?: string };
      return {
        label: data.display_name || fallback.label,
        lat,
        lng,
      };
    } catch {
      return fallback;
    }
  },
};

interface OsrmResponse {
  code?: string;
  routes?: {
    distance: number;
    duration: number;
    geometry?: {
      coordinates?: [number, number][];
    };
  }[];
}

export interface RoadRoute {
  routeCoords: [number, number][];
  distanceKm: number;
  durationMins: number;
}

export const osrmApi = {
  async getRoute(
    pickupLat: number,
    pickupLng: number,
    dropLat: number,
    dropLng: number
  ): Promise<RoadRoute | null> {
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${pickupLng},${pickupLat};${dropLng},${dropLat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = (await res.json()) as OsrmResponse;
      const route = data.routes?.[0];
      const rawCoords = route?.geometry?.coordinates;
      if (!route || !rawCoords || rawCoords.length === 0) return null;

      return {
        // OSRM returns [lng, lat]; Leaflet expects [lat, lng]
        routeCoords: rawCoords.map(([lng, lat]) => [lat, lng]),
        distanceKm: Math.round((route.distance / 1000) * 100) / 100,
        durationMins: Math.max(2, Math.round(route.duration / 60)),
      };
    } catch {
      return null;
    }
  },
};
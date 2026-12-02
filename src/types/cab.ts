export type Role = 'ROLE_RIDER' | 'ROLE_DRIVER' | 'ROLE_ADMIN';

export type VehicleType = 'BIKE' | 'AUTO' | 'CAB';

export type RideStatus = 'REQUESTED' | 'ACCEPTED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';

export type PaymentMethod = 'UPI' | 'CASH' | 'CARD';

export type AppView =
  | 'home'
  | 'book'
  | 'rides'
  | 'payments'
  | 'profile'
  | 'driver-hub'
  | 'about'
  | 'help'
  | 'contact';

export interface AuthUser {
  token: string;
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phnNumber: string;
  role: Role;
  createdAt?: string;
}

export interface DriverProfile {
  id: number;
  name: string;
  email: string;
  phnNumber: string;
  vehicleDetails: string;
  isAvailable?: boolean;
  available?: boolean;
  createdAt?: string;
}

export interface PaymentRecord {
  id: number;
  amount: number;
  paymentMethod: string;
  status: string;
  transactionId: string;
  createdAt?: string;
}

export interface ReviewRecord {
  id: number;
  rating: number;
  feedback?: string;
  comment?:string;
  createdAt?: string;
}

export interface Ride {
  id: number;
  version?: number;
  rider?: UserProfile | null;
  driver?: DriverProfile | null;
  pickupLocation: string;
  dropOffLocation: string;
  pickupLat?: number | null;
  pickupLng?: number | null;
  dropLat?: number | null;
  dropLng?: number | null;
  distanceKm?: number | null;
  estimatedMinutes?: number | null;
  vehicleType?: VehicleType | string | null;
  fare: number;
  status: RideStatus;
  otp?: string | null;
  cancelReason?: string | null;
  payment?: PaymentRecord | null;
  review?: ReviewRecord | null;
  createdAt?: string;
}

export interface FareEstimateResponse {
  distanceKm: number;
  estimatedMinutes: number;
  surgeMultiplier: number;
  fares: Record<VehicleType, number>;
}

export interface LocationPoint {
  label: string;
  lat: number;
  lng: number;
}

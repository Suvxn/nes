export type UserRole = "user" | "registration-team" | "admin";

export type RegistrationStatus = "pending" | "accepted" | "rejected";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at?: string;
}

export interface RegistrationRecord {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  college_name: string;
  enrollment_no: string;
  branch: string | null;
  year_of_study: string | null;
  city_state: string | null;
  id_card_imagekit_url: string;
  id_card_imagekit_file_id: string | null;
  registration_fee: number;
  fee_paid_confirmed: boolean;
  payment_proof_imagekit_url: string;
  payment_proof_imagekit_file_id: string | null;
  utr_id: string;
  transaction_id: string;
  payment_app: string | null;
  payment_date: string | null;
  status: RegistrationStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  resubmission_count: number;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    name: string;
    email: string;
    avatar_url: string | null;
    role: UserRole;
  } | null;
  reviewer?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  } | null;
}

export interface RegistrationConfig {
  fee: number;
  currency: string;
  qrUrl: string;
  upiId: string;
  upiPayeeName: string;
  note: string;
}

export type UserRole = "clinic_admin" | "od";

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Clinic {
  id: string;
  owner_id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  timezone: string;
  description: string | null;
  tech_setup_notes: string | null;
  subscription_status: "trial" | "active" | "cancelled";
  created_at: string;
}

export interface OdProfile {
  id: string;
  user_id: string;
  license_number: string;
  licensed_states: string[];
  specialties: string[];
  hourly_rate_min: number;
  hourly_rate_max: number;
  bio: string | null;
  years_experience: number;
  created_at: string;
}

export type ShiftStatus = "open" | "claimed" | "in_progress" | "completed" | "cancelled";

export interface Shift {
  id: string;
  clinic_id: string;
  date: string;
  start_time: string;
  end_time: string;
  offered_rate: number;
  status: ShiftStatus;
  assigned_od_id: string | null;
  video_room_url: string | null;
  notes: string | null;
  created_at: string;
  // Joined fields
  clinic?: Clinic;
  assigned_od?: Profile & { od_profile?: OdProfile };
}

export interface ShiftClaim {
  id: string;
  shift_id: string;
  od_id: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  // Joined
  od_profile?: Profile;
  shift?: Shift;
}

export interface PreferredOd {
  id: string;
  clinic_id: string;
  od_id: string;
  created_at: string;
  // Joined
  od_profile?: Profile & { od_profile?: OdProfile };
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  shift_id: string | null;
  content: string;
  read_at: string | null;
  created_at: string;
  // Joined
  sender?: Profile;
  receiver?: Profile;
}

export interface Review {
  id: string;
  shift_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "shift_available" | "shift_claimed" | "shift_accepted" | "shift_rejected" | "message" | "review";
  read: boolean;
  link: string | null;
  created_at: string;
}

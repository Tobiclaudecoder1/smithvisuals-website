export const AUTH_REQUIREMENTS = ["none", "key_only", "registered_users"] as const;
export type AuthRequirement = (typeof AUTH_REQUIREMENTS)[number];

export type ServiceRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  duration_minutes: number;
  price_cents: number | null;
  location: string | null;
  /**
   * The ONLY three modes the public booking route enforces
   * (app/api/public/bookings/route.ts). `login`/`invite_key` used to be listed
   * here and offered by the admin form while the route branched on
   * `registered_users`/`key_only` — picking "Login erforderlich" stored a value
   * nothing checked, i.e. an open service. `email_only` was the same kind of
   * lie: it fell through to the `none` path and required nothing.
   */
  auth_requirement: AuthRequirement;
  booking_number_required: boolean;
  max_per_slot: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type SlotRow = {
  id: string;
  service_id: string;
  date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  status: "available" | "blocked" | "cancelled";
  created_at: string;
  updated_at: string;
};

export type BookingRow = {
  id: string;
  slot_id: string;
  service_id: string;
  user_id: string | null;
  guest_name: string | null;
  guest_email: string | null;
  booking_number_id: string | null;
  invite_key_id: string | null;
  status: "pending" | "confirmed" | "cancelled" | "no_show" | "completed";
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type BookingNumberRow = {
  id: string;
  code: string;
  service_id: string | null;
  used: boolean;
  used_by_booking_id: string | null;
  created_at: string;
};

export type InviteKeyRow = {
  id: string;
  key: string;
  service_id: string | null;
  email: string | null;
  max_uses: number;
  use_count: number;
  active: boolean;
  expires_at: string | null;
  created_at: string;
};

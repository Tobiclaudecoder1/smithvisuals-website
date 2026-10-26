export type EventRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  event_date: string;
  event_time: string | null;
  event_end_date: string | null;
  event_end_time: string | null;
  location: string | null;
  registration_type: "participant" | "spectator" | "both";
  max_participants: number | null;
  max_spectators: number | null;
  registration_open: boolean;
  registration_deadline: string | null;
  requires_payment: boolean;
  price_cents: number | null;
  price_label: string | null;
  currency: string;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  allowed_class_ids: string[] | null;
  meta: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type EventInfoFieldRow = {
  id: string;
  event_id: string;
  label: string;
  value: string;
  sort_order: number;
  created_at: string;
};

export type EventRegistrationRow = {
  id: string;
  event_id: string;
  user_id: string | null;
  email: string;
  name: string;
  role: "participant" | "spectator";
  status: "registered" | "confirmed" | "cancelled" | "waitlist";
  payment_status: "free" | "pending" | "paid" | "refunded";
  payment_ref: string | null;
  payment_amount_cents: number | null;
  notes: string | null;
  form_data?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type EventRegistrationFormField = {
  id: string;
  event_id: string;
  label: string;
  field_type: "text" | "textarea" | "select" | "checkbox" | "number";
  options: string[] | null;
  option_capacities?: Record<string, number> | null;
  required: boolean;
  sort_order: number;
  placeholder: string | null;
  created_at: string;
};

export type EventWithDetails = EventRow & {
  info_fields?: EventInfoFieldRow[];
  registrations_count?: number;
  participants_count?: number;
  spectators_count?: number;
};

export type TestimonialRow = {
  id: string;
  name: string;
  role: string | null;
  company: string | null;
  avatar_url: string | null;
  content: string;
  rating: number | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  source: string | null;
  source_url: string | null;
  created_at: string;
  updated_at: string;
};

export type ReviewRow = {
  id: string;
  user_id: string | null;
  name: string;
  email: string | null;
  avatar_url: string | null;
  title: string | null;
  content: string;
  rating: number;
  target_type: "general" | "service" | "event" | "product" | "page";
  target_id: string | null;
  target_label: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

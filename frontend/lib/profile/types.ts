export type UserProfileGender =
  | "male"
  | "female"
  | "diverse"
  | "prefer_not_to_say";

export type UserProfileRow = {
  id: number;
  created_at: string;
  updated_at: string;
  user_id: string;
  full_name: string | null;
  gender: UserProfileGender | null;
  birthdate: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  occupation: string | null;
  notes: string | null;
};

export type UserProfileInput = Omit<
  UserProfileRow,
  "id" | "created_at" | "updated_at" | "user_id"
>;

export const USER_PROFILE_GENDER_OPTIONS: Array<{
  value: UserProfileGender;
  label: string;
}> = [
  { value: "male", label: "Männlich" },
  { value: "female", label: "Weiblich" },
  { value: "diverse", label: "Divers" },
  { value: "prefer_not_to_say", label: "Keine Angabe" },
];

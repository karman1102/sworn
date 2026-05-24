export type Profile = {
  id: string;
  display_name: string;
  avatar_color: string | null;
  created_at: string;
};

export type Pod = {
  id: string;
  name: string;
  goal: string | null;
  invite_token: string;
  created_by: string;
  created_at: string;
};

export type Checkin = {
  id: string;
  user_id: string;
  pod_id: string | null;
  steps: number | null;
  workout: boolean;
  weight_kg: number | null;
  sleep_hours: number | null;
  water_cups: number | null;
  supplements: boolean;
  off_plan: boolean;
  meal_photo_url: string | null;
  checked_in_at: string;
};

export type CheckinFormValues = {
  steps: string;
  workout: boolean;
  weight_kg: string;
  sleep_hours: string;
  water_cups: string;
  supplements: boolean;
  off_plan: boolean;
  meal_photo: File | null;
};

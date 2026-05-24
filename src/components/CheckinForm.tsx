"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { MealPhotoUpload } from "./MealPhotoUpload";
import type { CheckinFormValues } from "@/types";

const initialValues: CheckinFormValues = {
  steps: "",
  workout: false,
  weight_kg: "",
  sleep_hours: "",
  water_cups: "",
  supplements: false,
  off_plan: false,
  meal_photo: null,
};

export function CheckinForm() {
  const [values, setValues] = useState<CheckinFormValues>(initialValues);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  function update<K extends keyof CheckinFormValues>(
    key: K,
    value: CheckinFormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    // Phase 4: static — log and toast. Phase 5: POST /api/checkin.
    console.log("[checkin submit]", values);
    await new Promise((r) => setTimeout(r, 400));

    setLoading(false);
    toast.success("Check-in saved", {
      description: "Wired to the backend in Phase 5.",
    });
    router.push("/today");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <NumberField
        label="Steps"
        unit="steps"
        value={values.steps}
        onChange={(v) => update("steps", v)}
      />

      <SwitchField
        label="Did you work out?"
        required
        checked={values.workout}
        onChange={(v) => update("workout", v)}
      />

      <NumberField
        label="Weight"
        unit="kg"
        step="0.1"
        value={values.weight_kg}
        onChange={(v) => update("weight_kg", v)}
      />

      <NumberField
        label="Sleep"
        unit="hrs"
        step="0.5"
        value={values.sleep_hours}
        onChange={(v) => update("sleep_hours", v)}
      />

      <NumberField
        label="Water"
        unit="cups"
        value={values.water_cups}
        onChange={(v) => update("water_cups", v)}
      />

      <SwitchField
        label="Took supplements?"
        checked={values.supplements}
        onChange={(v) => update("supplements", v)}
      />

      <SwitchField
        label="Off plan today?"
        checked={values.off_plan}
        onChange={(v) => update("off_plan", v)}
      />

      <div className="flex flex-col gap-3">
        <Label className="text-base font-medium">Meal photo</Label>
        <MealPhotoUpload
          onPhotoChange={(file) => update("meal_photo", file)}
        />
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={loading}
        className="mt-2 h-14 w-full text-base bg-brand-mid hover:bg-brand-dark text-white"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Saving…
          </span>
        ) : (
          "Submit check-in"
        )}
      </Button>
    </form>
  );
}

function NumberField({
  label,
  unit,
  step,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  step?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-base font-medium">{label}</Label>
      <div className="relative">
        <Input
          type="number"
          inputMode="decimal"
          step={step ?? "1"}
          min="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 pr-16 text-base"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          {unit}
        </span>
      </div>
    </div>
  );
}

function SwitchField({
  label,
  required,
  checked,
  onChange,
}: {
  label: string;
  required?: boolean;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4">
      <Label className="text-base font-medium leading-tight">
        {label}
        {required && <span className="ml-1 text-destructive">*</span>}
      </Label>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        className="scale-125"
      />
    </div>
  );
}

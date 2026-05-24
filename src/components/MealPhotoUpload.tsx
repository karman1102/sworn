"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Props {
  onPhotoChange: (file: File | null) => void;
}

const MAX_BYTES = 5 * 1024 * 1024;

export function MealPhotoUpload({ onPhotoChange }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Revoke blob URL when preview changes or component unmounts.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      clear();
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      toast.error("Photo too large, max 5MB");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setPreview(URL.createObjectURL(file));
    onPhotoChange(file);
  }

  function clear() {
    if (inputRef.current) inputRef.current.value = "";
    setPreview(null);
    onPhotoChange(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
        id="meal-photo"
      />
      {!preview ? (
        <label htmlFor="meal-photo" className="cursor-pointer">
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-soft/40 bg-brand-pale/50 px-6 py-10 text-center transition hover:bg-brand-pale">
            <span className="text-3xl">📸</span>
            <span className="font-medium text-brand-dark">Add meal photo</span>
            <span className="text-xs text-muted-foreground">
              Tap to open camera
            </span>
          </div>
        </label>
      ) : (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Meal preview"
            className="w-full aspect-square rounded-xl object-cover"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={clear}
            className="absolute right-2 top-2"
          >
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}

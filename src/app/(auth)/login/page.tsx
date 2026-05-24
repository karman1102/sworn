"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setLoading(false);
      setError(error.message);
    }
    // On success the browser is already navigating to Google — leave loading on.
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-cream px-6">
      <div className="w-full max-w-sm flex flex-col items-center gap-10">
        <div className="text-center">
          <h1 className="text-6xl font-bold tracking-tight text-brand-dark">
            Sworn
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Daily accountability with the people who matter.
          </p>
        </div>

        <Button
          size="lg"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full h-14 text-base bg-brand-mid hover:bg-brand-dark text-white"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Redirecting…
            </span>
          ) : (
            "Continue with Google"
          )}
        </Button>

        {error && (
          <p className="text-sm text-destructive text-center">{error}</p>
        )}
      </div>
    </main>
  );
}

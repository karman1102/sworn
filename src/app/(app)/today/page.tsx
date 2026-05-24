import { redirect } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StreakDisplay } from "@/components/StreakDisplay";
import { createClient } from "@/lib/supabase/server";

export default async function TodayPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  // Self-heal: if the auth trigger never ran (e.g. signed in before it existed),
  // create the profile row using Google metadata.
  if (!profile) {
    const meta = user.user_metadata as Record<string, unknown> | null;
    const displayName =
      (typeof meta?.name === "string" && meta.name) ||
      (typeof meta?.full_name === "string" && meta.full_name) ||
      user.email?.split("@")[0] ||
      "there";

    await supabase
      .from("profiles")
      .insert({ id: user.id, display_name: displayName });

    profile = { display_name: displayName };
  }

  // MOCK — wired to real data in Phase 5.
  const streak = 0;
  const checkedInToday = false;

  async function signOut() {
    "use server";
    const supabase = createClient();
    await supabase.auth.signOut();
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-cream px-6 py-8">
      <div className="mx-auto flex max-w-md flex-col gap-8">
        <header className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Hey,</p>
            <h1 className="text-2xl font-bold text-brand-dark">
              {profile?.display_name ?? "friend"}
            </h1>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="text-xs text-muted-foreground underline-offset-2 hover:text-brand-dark hover:underline"
            >
              Sign out
            </button>
          </form>
        </header>

        <section>
          <StreakDisplay streak={streak} />
        </section>

        <section>
          {checkedInToday ? (
            <Card className="border-brand-soft/30 bg-brand-pale p-5">
              <p className="font-medium text-brand-dark">✓ Checked in today</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Come back tomorrow.
              </p>
            </Card>
          ) : (
            <Link
              href="/checkin"
              className="inline-flex h-14 w-full items-center justify-center rounded-lg bg-brand-mid text-base font-medium text-white transition hover:bg-brand-dark active:translate-y-px"
            >
              Check in for today
            </Link>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Your pod
          </h2>
          <Card className="p-6 text-center text-sm text-muted-foreground">
            Pod feed coming in Week 2
          </Card>
        </section>
      </div>
    </main>
  );
}

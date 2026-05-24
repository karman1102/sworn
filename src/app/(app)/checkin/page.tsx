import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckinForm } from "@/components/CheckinForm";
import { createClient } from "@/lib/supabase/server";

export default async function CheckinPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="min-h-screen bg-cream px-6 py-6">
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <Link
          href="/today"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-brand-dark"
        >
          ← Today
        </Link>

        <header>
          <h1 className="text-3xl font-bold text-brand-dark">
            Daily check-in
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quick log of how today went.
          </p>
        </header>

        <CheckinForm />
      </div>
    </main>
  );
}

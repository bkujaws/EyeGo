import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const role = user.user_metadata?.role;

  if (role === "clinic_admin") {
    redirect("/clinic/dashboard");
  }

  if (role === "od") {
    redirect("/od/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="max-w-md rounded-xl border bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-gray-900">
          Profile not configured
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Your account does not have a role assigned. Please contact support or
          register as a{" "}
          <a href="/signup/clinic" className="text-teal-600 hover:underline">
            clinic
          </a>{" "}
          or{" "}
          <a href="/signup/od" className="text-teal-600 hover:underline">
            optometrist
          </a>
          .
        </p>
      </div>
    </div>
  );
}

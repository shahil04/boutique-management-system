import { Suspense } from "react";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";

type LoginSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

async function LoginPageContent({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  const { error } = await searchParams;
  if (error) {
    redirect("/login/error");
  }

  async function loginAction(formData: FormData) {
    "use server";
    const username = formData.get("username");
    const password = formData.get("password");
    if (typeof username !== "string" || typeof password !== "string") {
      return;
    }
    try {
      await signIn("credentials", { username, password, redirectTo: "/" });
    } catch (error) {
      if (error instanceof AuthError) {
        redirect("/login/error");
      }
      throw error;
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-[#e6ddd0] bg-white p-7 shadow-sm sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b47b2b]">
          BoutiqueFlow
        </p>
        <h1 className="mt-3 text-2xl font-bold text-[#1f1a1c]">
          Administrator login
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#6d6265]">
          Sign in to open your boutique dashboard.
        </p>
        <form action={loginAction} className="mt-6 space-y-4">
          <label className="grid gap-1.5 text-sm font-medium text-[#51474a]">
            Username
            <input
              required
              name="username"
              type="text"
              autoComplete="username"
              maxLength={128}
              className="min-h-11 rounded-xl border border-[#e6ddd0] px-3"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-[#51474a]">
            Password
            <input
              required
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={1024}
              className="min-h-11 rounded-xl border border-[#e6ddd0] px-3"
            />
          </label>
          <button
            type="submit"
            className="min-h-12 w-full rounded-xl bg-[#5b1e31] px-4 py-3 text-sm font-semibold text-white hover:bg-[#471625]"
          >
            Sign in
          </button>
        </form>
        <p className="mt-5 text-xs leading-5 text-[#6d6265]">
          Login credentials are configured by the administrator in the server
          environment. There is no public registration.
        </p>
      </section>
    </main>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center text-sm text-[#6d6265]">
          Loading secure login...
        </main>
      }
    >
      <LoginPageContent searchParams={searchParams} />
    </Suspense>
  );
}

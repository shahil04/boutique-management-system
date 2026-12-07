import Link from "next/link";

export default function LoginErrorPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <section
        role="alert"
        className="w-full max-w-md rounded-3xl border border-[#e6ddd0] bg-white p-7 text-center shadow-sm sm:p-9"
      >
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b47b2b]">
          BoutiqueFlow
        </p>
        <h1 className="mt-3 text-2xl font-bold text-[#1f1a1c]">
          Login failed
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#6d6265]">
          The username or password could not be verified. Please contact your
          administrator to resolve this issue.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#5b1e31] px-4 py-3 text-sm font-semibold text-white hover:bg-[#471625]"
        >
          Go to login
        </Link>
      </section>
    </main>
  );
}

import { Suspense } from "react";
import { connection } from "next/server";
import BoutiqueApp from "@/components/BoutiqueApp";
import {
  getNextSerialNo,
  getSettings,
  listCustomers,
  listOrders,
} from "@/lib/db";
import { signOut } from "@/auth";
import { requireAuthenticatedPage } from "@/lib/authorization";

async function BoutiqueWorkspaceLoader() {
  await connection();
  await requireAuthenticatedPage();
  const [orders, customers, settings, nextSerialNo] = await Promise.all([
    listOrders(),
    listCustomers(),
    getSettings(),
    getNextSerialNo(),
  ]);
  const hasEnvGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <BoutiqueApp
      initialOrders={orders}
      initialCustomers={customers}
      initialSettings={settings}
      initialNextSerialNo={nextSerialNo}
      hasEnvGeminiKey={hasEnvGeminiKey}
      signOutAction={signOutAction}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#faf7f2] text-sm text-[#6d6265]">
          Loading BoutiqueFlow...
        </div>
      }
    >
      <BoutiqueWorkspaceLoader />
    </Suspense>
  );
}

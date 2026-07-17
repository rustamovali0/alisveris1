import type { Metadata } from "next";
import { AdminAccess } from "@/components/admin/admin-access";
import { SubscriptionsPanel } from "@/components/admin/subscriptions-panel";

export const metadata: Metadata = { title: "Mağaza abunəlikləri" };

export default function AdminSubscriptionsPage() {
  return (
    <AdminAccess>
      <div className="container-shell py-8">
        <SubscriptionsPanel />
      </div>
    </AdminAccess>
  );
}

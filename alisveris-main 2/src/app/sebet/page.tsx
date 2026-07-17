import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/site-shell";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = { title: "Səbət" };

export default function CartPage() {
  return (
    <SiteShell>
      <CartView />
    </SiteShell>
  );
}

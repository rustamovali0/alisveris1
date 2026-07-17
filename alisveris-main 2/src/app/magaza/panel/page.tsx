import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/site-shell";
import { StorePanel } from "@/components/stores/store-panel";

export const metadata: Metadata = { title: "Mağaza paneli" };

export default function StorePanelPage() {
  return (
    <SiteShell>
      <StorePanel />
    </SiteShell>
  );
}

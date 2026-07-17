"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  PackagePlus,
  Phone,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { useAccount } from "@/components/providers/account-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  fetchStoreOrders,
  fetchStoreSubscription,
  updateOrderStatus,
} from "@/lib/orders-api";
import type { Order, OrderStatus, StoreSubscription } from "@/types/marketplace";
import { formatDate } from "@/lib/utils";

const statusMeta: Record<OrderStatus, { label: string; tone: "amber" | "green" | "purple" | "red" }> = {
  yeni: { label: "Yeni", tone: "amber" },
  tesdiqlendi: { label: "Təsdiqləndi", tone: "purple" },
  tamamlandi: { label: "Tamamlandı", tone: "green" },
  legv_edildi: { label: "Ləğv edildi", tone: "red" },
};

const subscriptionMeta: Record<
  StoreSubscription["status"],
  { label: string; tone: "amber" | "green" | "red" | "slate"; icon: typeof CheckCircle2 }
> = {
  trial: { label: "Sınaq müddəti", tone: "amber", icon: Clock },
  aktiv: { label: "Aktiv", tone: "green", icon: CheckCircle2 },
  gecikib: { label: "Ödəniş gecikib", tone: "red", icon: AlertTriangle },
  dayandirilib: { label: "Dayandırılıb", tone: "slate", icon: XCircle },
};

export function StorePanel() {
  const router = useRouter();
  const { account, ready } = useAccount();
  const [subscription, setSubscription] = useState<StoreSubscription | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const storeId = account?.store?.id;

  useEffect(() => {
    if (!ready) return;
    if (!account) {
      router.replace("/giris");
      return;
    }
    if (account.accountType !== "store") {
      router.replace("/profil");
      return;
    }
    if (!account.store) {
      router.replace("/magaza-yarat");
      return;
    }
  }, [account, ready, router]);

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([fetchStoreSubscription(storeId), fetchStoreOrders(storeId)])
      .then(([subscriptionResult, orderResult]) => {
        if (cancelled) return;
        setSubscription(subscriptionResult);
        setOrders(orderResult);
        setError("");
      })
      .catch((loadError) => {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : "Panel yüklənmədi.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [storeId]);

  async function changeStatus(order: Order, status: OrderStatus) {
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order.id, status);
      setOrders((current) =>
        current.map((item) => (item.id === order.id ? { ...item, status } : item)),
      );
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Status yenilənmədi.");
    } finally {
      setUpdatingId(null);
    }
  }

  if (!ready || !account?.store) {
    return <div className="container-shell min-h-[60vh] py-10" />;
  }

  const sub = subscriptionMeta[subscription?.status ?? "trial"];
  const SubIcon = sub.icon;

  return (
    <div className="container-shell space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">{account.store.name} — Mağaza paneli</h1>
          <p className="mt-1 text-sm text-muted">Sifarişlərinizi və abunəlik statusunuzu buradan izləyin.</p>
        </div>
        <Button asChild>
          <Link href="/elan-yerlesdir">
            <PackagePlus className="h-4 w-4" />
            Yeni məhsul əlavə et
          </Link>
        </Button>
      </div>

      {error ? (
        <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
              <Banknote className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-muted">Aylıq abunəlik statusu</p>
              <div className="mt-1 flex items-center gap-2">
                <Badge tone={sub.tone}>
                  <SubIcon className="h-3.5 w-3.5" />
                  {sub.label}
                </Badge>
                {subscription ? (
                  <span className="text-sm text-muted">
                    {subscription.monthlyFee > 0
                      ? `${subscription.monthlyFee} ${subscription.currency}/ay`
                      : "Tarif hələ təyin olunmayıb"}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          {subscription ? (
            <div className="text-right text-sm">
              <p className="text-muted">Cari dövr bitir</p>
              <p className="font-black">{formatDate(subscription.currentPeriodEnd)}</p>
            </div>
          ) : null}
        </div>
        {subscription?.status === "gecikib" || subscription?.status === "dayandirilib" ? (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-danger">
            Aylıq ödənişiniz gecikib. Mağazanızın aktiv qalması üçün admin ilə əlaqə saxlayın.
          </p>
        ) : null}
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-black">Sifarişlər</h2>
          <Badge tone="slate">
            <ShoppingBag className="h-3.5 w-3.5" />
            {orders.length} sifariş
          </Badge>
        </div>

        {loading ? (
          <p className="text-sm text-muted">Yüklənir...</p>
        ) : orders.length === 0 ? (
          <p className="rounded-lg bg-background p-4 text-sm text-muted">
            Hələ sifariş yoxdur. Müştərilər məhsul səhifəsindən sifariş verdikdə burada görünəcək.
          </p>
        ) : (
          <div className="grid gap-3">
            {orders.map((order) => {
              const meta = statusMeta[order.status];
              return (
                <div className="rounded-lg border border-border p-4" key={order.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-muted">№ {order.orderNumber}</p>
                      <p className="mt-1 font-black">{order.customerName}</p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted">
                        <Phone className="h-3.5 w-3.5" />
                        {order.customerPhone}
                      </p>
                      {order.listingTitle ? (
                        <p className="mt-1 text-sm text-muted">
                          Məhsul: <span className="font-semibold text-foreground">{order.listingTitle}</span>
                          {order.quantity > 1 ? ` · ${order.quantity} ədəd` : ""}
                        </p>
                      ) : null}
                      {order.note ? <p className="mt-1 text-sm text-muted">Qeyd: {order.note}</p> : null}
                      <p className="mt-1 text-xs text-muted">{formatDate(order.createdAt)}</p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  {order.status === "yeni" || order.status === "tesdiqlendi" ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {order.status === "yeni" ? (
                        <Button
                          disabled={updatingId === order.id}
                          onClick={() => changeStatus(order, "tesdiqlendi")}
                          size="sm"
                        >
                          Təsdiqlə
                        </Button>
                      ) : null}
                      <Button
                        disabled={updatingId === order.id}
                        onClick={() => changeStatus(order, "tamamlandi")}
                        size="sm"
                        variant="secondary"
                      >
                        Tamamlandı
                      </Button>
                      <Button
                        disabled={updatingId === order.id}
                        onClick={() => changeStatus(order, "legv_edildi")}
                        size="sm"
                        variant="ghost"
                      >
                        Ləğv et
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

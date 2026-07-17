"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { groupCartByStore, useCartStore } from "@/stores/cart-store";
import { createCartOrder } from "@/lib/orders-api";
import { formatCurrency } from "@/lib/utils";

function StoreGroupCheckout({
  group,
  onDone,
}: {
  group: { storeId: string; storeName: string; items: { listingId: string; title: string; price: number; quantity: number }[] };
  onDone: (storeId: string, orderNumber: string) => void;
}) {
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  const total = group.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Ad və soyadınızı daxil edin.");
      return;
    }
    if (phone.trim().length < 6) {
      setError("Əlaqə nömrənizi daxil edin.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const number = await createCartOrder({
        storeId: group.storeId,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        note: note.trim() || undefined,
        items: group.items.map((item) => ({
          listingId: item.listingId,
          title: item.title,
          price: item.price,
          quantity: item.quantity,
        })),
      });
      setOrderNumber(number);
      onDone(group.storeId, number);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Sifariş göndərilmədi.");
    } finally {
      setSubmitting(false);
    }
  }

  if (orderNumber) {
    return (
      <Card className="grid place-items-center gap-2 p-5 text-center">
        <CheckCircle2 className="h-8 w-8 text-success" />
        <p className="font-black">{group.storeName} — sifariş qəbul edildi</p>
        <p className="text-sm text-muted">Sifariş № {orderNumber}. Satıcı tezliklə sizinlə əlaqə saxlayacaq.</p>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-black">{group.storeName}</h2>
        <span className="text-sm font-bold text-muted">{formatCurrency(total)}</span>
      </div>

      <div className="grid gap-3">
        {group.items.map((item) => (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-background p-3" key={item.listingId}>
            <div className="min-w-0">
              <p className="truncate font-semibold">{item.title}</p>
              <p className="text-sm text-muted">{formatCurrency(item.price)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                aria-label="Azalt"
                onClick={() => setQuantity(item.listingId, item.quantity - 1)}
                size="icon"
                type="button"
                variant="secondary"
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="w-6 text-center font-bold">{item.quantity}</span>
              <Button
                aria-label="Artır"
                onClick={() => setQuantity(item.listingId, item.quantity + 1)}
                size="icon"
                type="button"
                variant="secondary"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
              <Button
                aria-label="Sil"
                onClick={() => remove(item.listingId)}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Trash2 className="h-4 w-4 text-danger" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <form className="mt-4 grid gap-3 border-t border-border pt-4" onSubmit={submit}>
        <p className="text-sm font-bold">Sifarişi tamamlamaq üçün əlaqə məlumatları</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className="text-sm font-semibold">Ad, soyad</span>
            <Input className="mt-1.5" onChange={(event) => setName(event.target.value)} value={name} />
          </label>
          <label>
            <span className="text-sm font-semibold">Əlaqə nömrəsi</span>
            <Input
              className="mt-1.5"
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+994 XX XXX XX XX"
              type="tel"
              value={phone}
            />
          </label>
        </div>
        <label>
          <span className="text-sm font-semibold">Qeyd (istəyə bağlı)</span>
          <Input className="mt-1.5" onChange={(event) => setNote(event.target.value)} value={note} />
        </label>
        {error ? <p className="text-sm font-semibold text-danger" role="alert">{error}</p> : null}
        <Button disabled={submitting} type="submit">
          {submitting ? "Göndərilir..." : `Sifarişi təsdiqlə (${formatCurrency(total)})`}
        </Button>
      </form>
    </Card>
  );
}

export function CartView() {
  const items = useCartStore((state) => state.items);
  const clearStore = useCartStore((state) => state.clearStore);
  const groups = groupCartByStore(items);

  if (items.length === 0) {
    return (
      <div className="container-shell grid min-h-[50vh] place-items-center py-10 text-center">
        <div>
          <ShoppingBag className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-black">Səbətiniz boşdur</p>
          <p className="mt-1 text-sm text-muted">Məhsul səhifəsindən &quot;Səbətə əlavə et&quot; ilə əlavə edin.</p>
          <Button asChild className="mt-4">
            <Link href="/elanlar">Məhsullara bax</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-shell space-y-4 py-8">
      <h1 className="text-2xl font-black">Səbət</h1>
      {groups.map((group) => (
        <StoreGroupCheckout group={group} key={group.storeId} onDone={(storeId) => clearStore(storeId)} />
      ))}
    </div>
  );
}

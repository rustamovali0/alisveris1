"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createOrder } from "@/lib/orders-api";

type OrderFormProps = {
  storeId: string;
  listingId?: string;
  quantityEnabled?: boolean;
};

/**
 * Ödəniş inteqrasiyası yoxdur: müştəri ad-soyad və telefon yazır, sifariş
 * birbaşa mağazanın panelinə düşür, satıcı özü müştəri ilə əlaqə saxlayır.
 */
export function OrderForm({ storeId, listingId, quantityEnabled = true }: OrderFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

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
      const number = await createOrder({
        storeId,
        listingId,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        quantity,
        note: note.trim() || undefined,
      });
      setOrderNumber(number);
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
        <p className="font-black">Sifarişiniz qəbul edildi</p>
        <p className="text-sm text-muted">
          Sifariş № {orderNumber}. Satıcı tezliklə {phone} nömrəsi ilə sizinlə əlaqə saxlayacaq.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-2">
        <ShoppingBag className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-black">Sifariş ver</h2>
      </div>
      <form className="grid gap-3" onSubmit={submit}>
        <label>
          <span className="text-sm font-semibold">Ad, soyad</span>
          <Input
            className="mt-1.5"
            onChange={(event) => setName(event.target.value)}
            placeholder="Məsələn, Əli Vəliyev"
            value={name}
          />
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
        {quantityEnabled ? (
          <label>
            <span className="text-sm font-semibold">Say</span>
            <Input
              className="mt-1.5"
              min={1}
              onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))}
              type="number"
              value={quantity}
            />
          </label>
        ) : null}
        <label>
          <span className="text-sm font-semibold">Qeyd (istəyə bağlı)</span>
          <Input
            className="mt-1.5"
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ölçü, rəng və s."
            value={note}
          />
        </label>
        {error ? <p className="text-sm font-semibold text-danger" role="alert">{error}</p> : null}
        <Button className="w-full" disabled={submitting} type="submit">
          {submitting ? "Göndərilir..." : "Sifarişi təsdiqlə"}
        </Button>
      </form>
    </Card>
  );
}

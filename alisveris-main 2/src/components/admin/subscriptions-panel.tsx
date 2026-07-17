"use client";

import { useEffect, useState } from "react";
import { Banknote, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  fetchAllSubscriptions,
  markSubscriptionPaid,
  setSubscriptionFee,
} from "@/lib/orders-api";
import type { StoreSubscription, SubscriptionStatus } from "@/types/marketplace";
import { formatDate } from "@/lib/utils";

type Row = StoreSubscription & { storeName: string };

const statusTone: Record<SubscriptionStatus, "amber" | "green" | "red" | "slate"> = {
  trial: "amber",
  aktiv: "green",
  gecikib: "red",
  dayandirilib: "slate",
};

export function SubscriptionsPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feeDrafts, setFeeDrafts] = useState<Record<string, string>>({});

  function load() {
    setLoading(true);
    fetchAllSubscriptions()
      .then((data) => {
        setRows(data);
        setError("");
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Yüklənmədi."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function markPaid(storeId: string) {
    setBusyId(storeId);
    try {
      await markSubscriptionPaid(storeId, 1);
      load();
    } catch (payError) {
      setError(payError instanceof Error ? payError.message : "Əməliyyat uğursuz oldu.");
    } finally {
      setBusyId(null);
    }
  }

  async function saveFee(storeId: string) {
    const value = Number(feeDrafts[storeId]);
    if (!Number.isFinite(value) || value < 0) return;
    setBusyId(storeId);
    try {
      await setSubscriptionFee(storeId, value);
      load();
    } catch (feeError) {
      setError(feeError instanceof Error ? feeError.message : "Tarif yenilənmədi.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Banknote className="h-5 w-5 text-primary" />
        <h1 className="text-2xl font-black">Mağaza abunəlikləri</h1>
      </div>
      <p className="text-sm text-muted">
        Ödəniş kart inteqrasiyası yoxdur — mağaza sahibi sizə offline ödəyəndə &quot;Bu ay ödədi&quot;
        düyməsini basın, dövr avtomatik 1 ay uzanır.
      </p>

      {error ? (
        <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted">Yüklənir...</p>
      ) : rows.length === 0 ? (
        <p className="rounded-lg bg-background p-4 text-sm text-muted">Hələ mağaza yoxdur.</p>
      ) : (
        <div className="grid gap-3">
          {rows.map((row) => (
            <Card className="p-4" key={row.storeId}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-black">{row.storeName}</p>
                  <div className="mt-1 flex items-center gap-2 text-sm text-muted">
                    <Badge tone={statusTone[row.status]}>{row.status}</Badge>
                    <span>Bitmə tarixi: {formatDate(row.currentPeriodEnd)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    className="h-9 w-28"
                    onChange={(event) =>
                      setFeeDrafts((current) => ({ ...current, [row.storeId]: event.target.value }))
                    }
                    placeholder={String(row.monthlyFee || 0)}
                    type="number"
                    value={feeDrafts[row.storeId] ?? ""}
                  />
                  <Button
                    disabled={busyId === row.storeId}
                    onClick={() => saveFee(row.storeId)}
                    size="sm"
                    variant="secondary"
                  >
                    Tarifi saxla (AZN)
                  </Button>
                  <Button disabled={busyId === row.storeId} onClick={() => markPaid(row.storeId)} size="sm">
                    <CheckCircle2 className="h-4 w-4" />
                    Bu ay ödədi
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

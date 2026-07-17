import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Order, OrderStatus, StoreSubscription, SubscriptionStatus } from "@/types/marketplace";

type Row = Record<string, unknown>;

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function relationTitle(value: unknown) {
  if (Array.isArray(value)) return text((value[0] as Row | undefined)?.title, undefined as unknown as string) || undefined;
  if (value && typeof value === "object") return text((value as Row).title) || undefined;
  return undefined;
}

const ORDER_STATUSES: OrderStatus[] = ["yeni", "tesdiqlendi", "tamamlandi", "legv_edildi"];
const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = ["trial", "aktiv", "gecikib", "dayandirilib"];

function mapOrder(row: Row): Order {
  const status = text(row.status, "yeni");
  const itemRows = Array.isArray(row.order_items) ? (row.order_items as Row[]) : [];
  return {
    id: text(row.id),
    orderNumber: text(row.order_number, "—"),
    listingId: row.listing_id ? text(row.listing_id) : undefined,
    listingTitle: relationTitle(row.listings),
    storeId: text(row.store_id),
    customerName: text(row.customer_name),
    customerPhone: text(row.customer_phone),
    quantity: Number(row.quantity) || 1,
    note: row.note ? text(row.note) : undefined,
    status: (ORDER_STATUSES as string[]).includes(status) ? (status as OrderStatus) : "yeni",
    createdAt: text(row.created_at),
    items: itemRows.length
      ? itemRows.map((item) => ({
          title: text(item.title, "Məhsul"),
          price: Number(item.price) || 0,
          quantity: Number(item.quantity) || 1,
        }))
      : undefined,
  };
}

function mapSubscription(row: Row): StoreSubscription {
  const status = text(row.status, "trial");
  return {
    storeId: text(row.store_id),
    monthlyFee: Number(row.monthly_fee) || 0,
    currency: text(row.currency, "AZN"),
    status: (SUBSCRIPTION_STATUSES as string[]).includes(status) ? (status as SubscriptionStatus) : "trial",
    currentPeriodStart: text(row.current_period_start),
    currentPeriodEnd: text(row.current_period_end),
    lastPaymentAt: row.last_payment_at ? text(row.last_payment_at) : undefined,
  };
}

/**
 * Müştəri sifariş formunu göndərəndə çağırılır. Giriş tələb olunmur — ad,
 * soyad və telefon kifayətdir. Ödəniş inteqrasiyası yoxdur, sifariş birbaşa
 * mağazanın panelinə düşür.
 */
export async function createOrder(input: {
  storeId: string;
  listingId?: string;
  customerName: string;
  customerPhone: string;
  quantity?: number;
  note?: string;
}) {
  if (!isSupabaseConfigured) {
    throw new Error("Sifariş sistemi hazırda əlçatan deyil.");
  }
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("orders")
    .insert({
      store_id: input.storeId,
      listing_id: input.listingId ?? null,
      customer_name: input.customerName.trim(),
      customer_phone: input.customerPhone.trim(),
      quantity: input.quantity ?? 1,
      note: input.note?.trim() || null,
    })
    .select("order_number")
    .single();
  if (error) throw new Error(error.message);
  return text(data?.order_number, "");
}

/**
 * Səbətdəki bir mağazaya aid məhsulları tək sifariş kimi göndərir. Ödəniş
 * yoxdur — ad, soyad və telefon kifayətdir.
 */
export async function createCartOrder(input: {
  storeId: string;
  customerName: string;
  customerPhone: string;
  note?: string;
  items: { listingId?: string; title: string; price: number; quantity: number }[];
}) {
  if (!isSupabaseConfigured) {
    throw new Error("Sifariş sistemi hazırda əlçatan deyil.");
  }
  if (input.items.length === 0) {
    throw new Error("Səbətdə məhsul yoxdur.");
  }
  const supabase = createSupabaseBrowserClient();
  const totalQuantity = input.items.reduce((sum, item) => sum + item.quantity, 0);

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      store_id: input.storeId,
      listing_id: input.items.length === 1 ? input.items[0].listingId ?? null : null,
      customer_name: input.customerName.trim(),
      customer_phone: input.customerPhone.trim(),
      quantity: totalQuantity,
      note: input.note?.trim() || null,
    })
    .select("id, order_number")
    .single();
  if (orderError) throw new Error(orderError.message);

  const { error: itemsError } = await supabase.from("order_items").insert(
    input.items.map((item) => ({
      order_id: order.id,
      listing_id: item.listingId ?? null,
      title: item.title,
      price: item.price,
      quantity: item.quantity,
    })),
  );
  if (itemsError) throw new Error(itemsError.message);

  return text(order.order_number, "");
}

/** Mağaza sahibinin panelində sifarişlər siyahısı üçün. */
export async function fetchStoreOrders(storeId: string): Promise<Order[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,order_number,listing_id,store_id,customer_name,customer_phone,quantity,note,status,created_at,listings(title),order_items(id,title,price,quantity)",
    )
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map(mapOrder);
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  if (!isSupabaseConfigured) return;
  const { error } = await createSupabaseBrowserClient()
    .from("orders")
    .update({ status })
    .eq("id", orderId);
  if (error) throw new Error(error.message);
}

/** Mağaza sahibi panelində "aylıq abunəlik" statusunu göstərmək üçün. */
export async function fetchStoreSubscription(storeId: string): Promise<StoreSubscription | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("store_subscriptions")
    .select("store_id,monthly_fee,currency,status,current_period_start,current_period_end,last_payment_at")
    .eq("store_id", storeId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapSubscription(data as Row) : null;
}

/** Admin panelində bütün mağazaların abunəlik siyahısı üçün. */
export async function fetchAllSubscriptions(): Promise<(StoreSubscription & { storeName: string })[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("store_subscriptions")
    .select("store_id,monthly_fee,currency,status,current_period_start,current_period_end,last_payment_at,stores(name)")
    .order("current_period_end", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map((row) => {
    const storeRelation = row.stores as Row | Row[] | undefined;
    const storeRow = Array.isArray(storeRelation) ? storeRelation[0] : storeRelation;
    return {
      ...mapSubscription(row),
      storeName: text(storeRow?.name, "Mağaza"),
    };
  });
}

/** Admin "bu ay ödədi" düyməsinə basanda çağırır — dövrü uzadır. */
export async function markSubscriptionPaid(storeId: string, months = 1) {
  if (!isSupabaseConfigured) return;
  const { error } = await createSupabaseBrowserClient().rpc("mark_subscription_paid", {
    target_store: storeId,
    months,
  });
  if (error) throw new Error(error.message);
}

export async function setSubscriptionFee(storeId: string, monthlyFee: number) {
  if (!isSupabaseConfigured) return;
  const { error } = await createSupabaseBrowserClient()
    .from("store_subscriptions")
    .update({ monthly_fee: monthlyFee })
    .eq("store_id", storeId);
  if (error) throw new Error(error.message);
}

export async function suspendSubscription(storeId: string) {
  if (!isSupabaseConfigured) return;
  const { error } = await createSupabaseBrowserClient()
    .from("store_subscriptions")
    .update({ status: "dayandirilib" })
    .eq("store_id", storeId);
  if (error) throw new Error(error.message);
}

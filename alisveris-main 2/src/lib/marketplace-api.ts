import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Listing } from "@/types/marketplace";

type Row = Record<string, unknown>;

type ListingWithCategory = Listing & {
  categoryId?: string;
};

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function numeric(value: unknown, fallback = 0) {
  return typeof value === "number" ? value : Number(value ?? fallback) || fallback;
}

function boolean(value: unknown) {
  return Boolean(value);
}

function formatListingNumber(id: string) {
  return id.slice(-8).toUpperCase();
}

function imageUrlFromPath(path: string) {
  if (!path) return "";
  const supabase = createSupabaseServerClient();
  return supabase.storage.from("listing-images").getPublicUrl(path).data.publicUrl;
}

function mapListing(row: Row): ListingWithCategory {
  const images = Array.isArray(row.listing_images)
    ? (row.listing_images as Row[])
        .map((imageRow) => text(imageRow.storage_path))
        .filter(Boolean)
        .map(imageUrlFromPath)
    : [];
  const primaryImage = images[0] || "https://api.dicebear.com/6.x/shapes/svg?seed=listing";
  const storeRelation = row.stores as Row | undefined;
  const profileRelation = row.profiles as Row | undefined;
  const categoryRelation = row.categories as Row | undefined;

  const storeName = text(storeRelation?.name) || undefined;
  const sellerName = text(profileRelation?.full_name) || storeName || "Satıcı";

  return {
    id: text(row.id),
    listingNumber: formatListingNumber(text(row.id, "")),
    slug: text(row.slug),
    title: text(row.title, "Məhsul"),
    price: numeric(row.price),
    currency: text(row.currency, "AZN") as "AZN",
    city: text(row.city),
    district: text(row.district),
    date: text(row.created_at),
    category: text(categoryRelation?.name, "Digər"),
    subcategory: "",
    condition: text(row.condition, "used") as "new" | "used",
    sellerType: text(row.store_id) ? "store" : "individual",
    sellerId: text(row.seller_id),
    sellerName,
    storeName,
    storeId: text(row.store_id),
    isPremium: boolean(row.is_premium),
    isVip: boolean(row.is_vip),
    delivery: boolean(row.delivery_available),
    image: primaryImage,
    images,
    views: numeric(row.views),
    favorites: numeric(row.favorites),
    phone: text(row.phone),
    whatsapp: text(row.whatsapp),
    description: text(row.description),
    attributes: {},
    categoryId: text(row.category_id),
  };
}

export async function fetchListingBySlug(slug: string): Promise<Listing | null> {
  if (!isSupabaseConfigured) return null;

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("listings")
    .select(
      `id,slug,title,price,currency,condition,description,delivery_available,is_premium,is_vip,created_at,store_id,seller_id,phone,whatsapp,views,favorites,categories(name),stores(name),profiles(full_name),listing_images(storage_path,is_primary)`,
    )
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) return null;

  return mapListing(data as Row);
}

export async function fetchRelatedListings(category: string, excludeId: string, limit = 4): Promise<Listing[]> {
  if (!isSupabaseConfigured) return [];

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("listings")
    .select(
      `id,slug,title,price,currency,condition,delivery_available,is_premium,is_vip,created_at,store_id,seller_id,phone,whatsapp,views,favorites,categories(name),stores(name),profiles(full_name),listing_images(storage_path,is_primary)`,
    )
    .eq("status", "active")
    .eq("categories.name", category)
    .neq("id", excludeId)
    .limit(limit)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return ((data ?? []) as Row[]).map(mapListing);
}

export async function fetchStoreListings(storeId: string, excludeId: string, limit = 4): Promise<Listing[]> {
  if (!isSupabaseConfigured) return [];

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("listings")
    .select(
      `id,slug,title,price,currency,condition,delivery_available,is_premium,is_vip,created_at,store_id,seller_id,phone,whatsapp,views,favorites,categories(name),stores(name),profiles(full_name),listing_images(storage_path,is_primary)`,
    )
    .eq("status", "active")
    .eq("store_id", storeId)
    .neq("id", excludeId)
    .limit(limit)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return ((data ?? []) as Row[]).map(mapListing);
}

import type { LucideIcon } from "lucide-react";

export type ListingCondition = "new" | "used";
export type SellerType = "individual" | "store";
export type ListingStatus =
  | "draft"
  | "pending"
  | "active"
  | "rejected"
  | "expired"
  | "sold"
  | "disabled";

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon: LucideIcon;
  subcategories: string[];
  accent: string;
};

export type CategoryTreeNode = {
  id: string;
  name: string;
  slug: string;
  children?: CategoryTreeNode[];
};

export type Listing = {
  id: string;
  listingNumber: string;
  slug: string;
  title: string;
  price: number;
  currency: "AZN";
  city: string;
  district: string;
  date: string;
  category: string;
  subcategory: string;
  condition: ListingCondition;
  sellerType: SellerType;
  sellerId?: string;
  sellerName: string;
  storeName?: string;
  /** Supabase `stores.id` — yalnız real mağaza məlumatı olduqda dolur, sifariş formu üçün lazımdır. */
  storeId?: string;
  isPremium: boolean;
  isVip?: boolean;
  delivery: boolean;
  image: string;
  images: string[];
  views: number;
  favorites: number;
  phone: string;
  whatsapp: string;
  description: string;
  attributes: Record<string, string>;
};

export type Store = {
  id: string;
  name: string;
  slug: string;
  category: string;
  logo: string;
  city: string;
  listingsCount: number;
  rating: number;
  verified: boolean;
};

export type DashboardMetric = {
  label: string;
  value: string;
  delta: string;
};

export type OrderStatus = "yeni" | "tesdiqlendi" | "tamamlandi" | "legv_edildi";

export type OrderItem = {
  title: string;
  price: number;
  quantity: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  listingId?: string;
  listingTitle?: string;
  storeId: string;
  customerName: string;
  customerPhone: string;
  quantity: number;
  note?: string;
  status: OrderStatus;
  createdAt: string;
  items?: OrderItem[];
};

export type SubscriptionStatus = "trial" | "aktiv" | "gecikib" | "dayandirilib";

export type StoreSubscription = {
  storeId: string;
  monthlyFee: number;
  currency: string;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  lastPaymentAt?: string;
};

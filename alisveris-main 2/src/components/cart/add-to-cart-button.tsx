"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/cart-store";

type AddToCartButtonProps = {
  listingId: string;
  storeId: string;
  storeName: string;
  title: string;
  price: number;
  image: string;
};

export function AddToCartButton({ listingId, storeId, storeName, title, price, image }: AddToCartButtonProps) {
  const add = useCartStore((state) => state.add);
  const [added, setAdded] = useState(false);

  function handleClick() {
    add({ listingId, storeId, storeName, title, price, image }, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <Button className="w-full" onClick={handleClick} type="button" variant="secondary">
      {added ? <Check className="h-4 w-4 text-success" /> : <ShoppingCart className="h-4 w-4" />}
      {added ? "Səbətə əlavə olundu" : "Səbətə əlavə et"}
    </Button>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/cart-store";

export function CartButton({ className }: { className?: string }) {
  const count = useCartStore((state) => state.totalCount());
  const [mounted, setMounted] = useState(false);

  // Zustand persist yalnız client-də hidrasiya olur — SSR/CSR uyğunsuzluğunun
  // qarşısını almaq üçün ilk render-də sayı göstərmirik.
  useEffect(() => setMounted(true), []);

  return (
    <Button asChild className={className} size="icon" variant="ghost">
      <Link aria-label="Səbət" className="relative" href="/sebet">
        <ShoppingCart className="h-5 w-5" />
        {mounted && count > 0 ? (
          <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] font-black text-white">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}

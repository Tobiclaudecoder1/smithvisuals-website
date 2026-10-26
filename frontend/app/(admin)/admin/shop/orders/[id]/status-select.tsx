"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateOrderStatusAction } from "@/lib/shop/admin-actions";
import { SHOP_ORDER_STATUSES, SHOP_ORDER_STATUS_LABELS } from "@/lib/shop/types";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export default function OrderStatusSelect({
  orderId,
  status,
}: {
  orderId: number;
  status: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleChange(next: string) {
    setError(null);
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, next);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-1">
      <Select value={status} onValueChange={handleChange} disabled={isPending}>
        <SelectTrigger className="w-44" aria-label="Bestellstatus ändern">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SHOP_ORDER_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {SHOP_ORDER_STATUS_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

"use server";

// Server Actions für den Shop-Admin.
//
// AUTHZ: Es gibt keine RLS mehr — ein Layout guarded keine Server Action. Jeder
// Export startet mit `requireShopAdmin()`, das `requireAdminAccess()` aufruft
// UND prüft, ob das Shop-Modul überhaupt aktiv ist. `check:guards` löst den
// Helper über den Call-Graph auf.
import { revalidatePath } from "next/cache";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  createDiscount,
  createProduct,
  deleteDiscount,
  deleteProduct,
  updateDiscount,
  updateOrderStatus,
  updateProduct,
} from "./repository";
import {
  validateDiscount,
  validateProduct,
  type DiscountFormValues,
  type ProductFormValues,
} from "./admin-validation";
import { SHOP_ORDER_STATUSES, type ShopOrderStatus } from "./types";

type ActionResult = { error: string | null };
type SaveResult = ActionResult & { id?: number };

async function requireShopAdmin(): Promise<void> {
  await requireAdminAccess();
  const config = await getModuleConfig();
  if (!config.shop) throw new Error("Das Shop-Modul ist deaktiviert.");
}

/**
 * Slug, SKU und Rabattcode sind UNIQUE. Ohne Übersetzung landet der rohe
 * Postgres-Text ("duplicate key value violates unique constraint …") im
 * Formular — für Redakteure unbrauchbar.
 */
function toGermanError(err: unknown, fallback: string): string {
  const pg = err as { code?: string; constraint?: string };
  if (pg?.code === "23505") {
    const constraint = pg.constraint ?? "";
    if (constraint.includes("slug")) return "Dieser Slug ist bereits vergeben.";
    if (constraint.includes("sku")) return "Diese SKU ist bereits vergeben.";
    if (constraint.includes("code")) return "Diesen Rabattcode gibt es bereits.";
    return "Ein eindeutiger Wert (Slug, SKU oder Code) ist bereits vergeben.";
  }
  return err instanceof Error ? err.message : fallback;
}

// --------------- Produkte ---------------

export async function saveProductAction(
  id: number | null,
  values: ProductFormValues,
): Promise<SaveResult> {
  await requireShopAdmin();

  const checked = validateProduct(values);
  if (checked.values === null) return { error: checked.error };

  try {
    const product = id
      ? await updateProduct(id, checked.values)
      : await createProduct(checked.values);
    revalidatePath("/admin/shop");
    return { error: null, id: product.id };
  } catch (err) {
    return { error: toGermanError(err, "Speichern fehlgeschlagen.") };
  }
}

export async function toggleProductActiveAction(
  id: number,
  isActive: boolean,
): Promise<ActionResult> {
  await requireShopAdmin();
  try {
    await updateProduct(id, { isActive });
    revalidatePath("/admin/shop");
    return { error: null };
  } catch (err) {
    return { error: toGermanError(err, "Aktualisierung fehlgeschlagen.") };
  }
}

export async function deleteProductAction(id: number): Promise<ActionResult> {
  await requireShopAdmin();
  try {
    await deleteProduct(id);
    revalidatePath("/admin/shop");
    return { error: null };
  } catch (err) {
    // FK-Verletzung gibt es hier nicht (order_items setzen product_id auf NULL),
    // aber ein Produkt kann trotzdem an anderer Stelle hängen.
    return { error: toGermanError(err, "Löschen fehlgeschlagen.") };
  }
}

// --------------- Rabattcodes ---------------

export async function saveDiscountAction(
  id: number | null,
  values: DiscountFormValues,
): Promise<SaveResult> {
  await requireShopAdmin();

  const checked = validateDiscount(values);
  if (checked.values === null) return { error: checked.error };

  try {
    const discount = id
      ? await updateDiscount(id, checked.values)
      : await createDiscount(checked.values);
    revalidatePath("/admin/shop/discounts");
    return { error: null, id: discount.id };
  } catch (err) {
    return { error: toGermanError(err, "Speichern fehlgeschlagen.") };
  }
}

export async function deleteDiscountAction(id: number): Promise<ActionResult> {
  await requireShopAdmin();
  try {
    await deleteDiscount(id);
    revalidatePath("/admin/shop/discounts");
    return { error: null };
  } catch (err) {
    return { error: toGermanError(err, "Löschen fehlgeschlagen.") };
  }
}

// --------------- Bestellungen ---------------

// Bestellungen sind bewusst NICHT löschbar (Buchhaltung) — es gibt hier keine
// deleteOrderAction. Stornierung läuft über den Status.
export async function updateOrderStatusAction(
  id: number,
  status: string,
): Promise<ActionResult> {
  await requireShopAdmin();

  if (!SHOP_ORDER_STATUSES.includes(status as ShopOrderStatus)) {
    return { error: "Unbekannter Bestellstatus." };
  }

  try {
    await updateOrderStatus(id, status as ShopOrderStatus);
    revalidatePath("/admin/shop/orders");
    revalidatePath(`/admin/shop/orders/${id}`);
    return { error: null };
  } catch (err) {
    return { error: toGermanError(err, "Statuswechsel fehlgeschlagen.") };
  }
}

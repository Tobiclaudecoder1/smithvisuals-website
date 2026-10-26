"use server";

// Server Actions für den Kundenstamm.
//
// AUTHZ: Es gibt keine RLS mehr — ein Layout guarded keine Server Action. Jeder
// Export startet mit `requireCustomersAdmin()`, das `requireAdminAccess()`
// aufruft UND prüft, ob das Modul überhaupt aktiv ist. `check:guards` löst den
// Helper über den Call-Graph auf.
import { revalidatePath } from "next/cache";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  createCustomer,
  createCustomerContact,
  deleteCustomerContact,
  setCustomerActive,
  updateCustomer,
  updateCustomerContact,
} from "./repository";
import {
  validateCustomer,
  validateCustomerContact,
  type CustomerContactFormValues,
  type CustomerFormValues,
} from "./admin-validation";

type ActionResult = { error: string | null };
type SaveResult = ActionResult & { id?: number };

async function requireCustomersAdmin(): Promise<void> {
  await requireAdminAccess();
  const config = await getModuleConfig();
  if (!config.kunden) throw new Error("Das Kunden-Modul ist deaktiviert.");
}

function revalidateCustomer(id?: number): void {
  revalidatePath("/admin/kunden");
  if (id) revalidatePath(`/admin/kunden/${id}`);
}

export async function saveCustomerAction(
  id: number | null,
  values: CustomerFormValues,
): Promise<SaveResult> {
  await requireCustomersAdmin();

  const { error, values: normalized } = validateCustomer(values);
  if (!normalized) return { error: error ?? "Ungültige Eingabe." };

  try {
    const row = id ? await updateCustomer(id, normalized) : await createCustomer(normalized);
    revalidateCustomer(row.id);
    return { error: null, id: row.id };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Kunde konnte nicht gespeichert werden." };
  }
}

/** Archivieren statt Löschen — an Kunden hängen später Belege und Aufträge. */
export async function setCustomerActiveAction(
  id: number,
  isActive: boolean,
): Promise<ActionResult> {
  await requireCustomersAdmin();

  try {
    await setCustomerActive(id, isActive);
    revalidateCustomer(id);
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Status konnte nicht geändert werden." };
  }
}

export async function saveCustomerContactAction(
  customerId: number,
  contactId: number | null,
  values: CustomerContactFormValues,
): Promise<SaveResult> {
  await requireCustomersAdmin();

  const { error, values: normalized } = validateCustomerContact(values);
  if (!normalized) return { error: error ?? "Ungültige Eingabe." };

  try {
    const row = contactId
      ? await updateCustomerContact(contactId, normalized)
      : await createCustomerContact({ ...normalized, customerId });
    revalidateCustomer(customerId);
    return { error: null, id: row.id };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Ansprechpartner konnte nicht gespeichert werden.",
    };
  }
}

export async function deleteCustomerContactAction(
  customerId: number,
  contactId: number,
): Promise<ActionResult> {
  await requireCustomersAdmin();

  try {
    await deleteCustomerContact(contactId);
    revalidateCustomer(customerId);
    return { error: null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Ansprechpartner konnte nicht gelöscht werden.",
    };
  }
}

import { NextResponse } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getProductsByIds, listProducts } from "@/lib/shop/repository";
import { MAX_ITEMS, toPublicProduct } from "@/components/shop/types";

/**
 * Öffentliche Produktliste. Nur `is_active = true`, und nur die Felder aus
 * `toPublicProduct()` — die Zeile selbst trägt Metadaten und Bestandsflags, die
 * niemanden von außen etwas angehen.
 *
 * `?ids=1,2,3` ist der Pfad des Warenkorbs: der localStorage kennt nur IDs und
 * Mengen, die Preise holt er sich hier bei jeder Ansicht frisch.
 */
export async function GET(request: Request) {
  const config = await getModuleConfig();
  if (!config.shop) {
    return NextResponse.json({ error: "Shop-Modul ist deaktiviert." }, { status: 404 });
  }

  const raw = new URL(request.url).searchParams.get("ids");

  try {
    let products;
    if (raw === null) {
      products = await listProducts({ activeOnly: true });
    } else {
      const ids = [
        ...new Set(
          raw
            .split(",")
            .map((part) => Number(part.trim()))
            .filter((n) => Number.isInteger(n) && n > 0),
        ),
      ].slice(0, MAX_ITEMS);
      // `getProductsByIds` filtert bewusst NICHT auf is_active (der Checkout
      // braucht auch deaktivierte Zeilen für seine Fehlermeldung) — hier schon.
      products =
        ids.length === 0 ? [] : (await getProductsByIds(ids)).filter((p) => p.isActive);
    }

    return NextResponse.json({ ok: true, data: products.map(toPublicProduct) });
  } catch (err: unknown) {
    // Detail ins Log, nach außen ein fester Text — die Message kann SQL und
    // Spaltennamen tragen.
    console.error("[public/shop/products] fetch failed:", err);
    return NextResponse.json(
      { error: "Produkte konnten nicht geladen werden." },
      { status: 500 },
    );
  }
}

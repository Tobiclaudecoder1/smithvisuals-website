// Selbstcheck des Warenkorb-Stores und der Ausverkauft-Regel:
//   npx tsx components/shop/__check.ts
//
// Der Store ist die einzige nicht-triviale Logik der öffentlichen Oberfläche:
// er liest fremde Daten (localStorage kann jeder im Browser editieren) und
// muss sie genauso hart filtern wie der Checkout auf dem Server. Ohne DB,
// ohne Framework, ohne Fixtures — nur ein Stub für `window`.
import assert from "node:assert/strict";

class FakeStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

const storage = new FakeStorage();
globalThis.window = {
  localStorage: storage,
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
} as unknown as Window & typeof globalThis;

const raw = (value: unknown) => storage.setItem("shop-cart", JSON.stringify(value));

async function main() {
  const { addToCart, clearCart, readCart, removeFromCart, setQuantity } = await import("./cart");
  const { MAX_ITEMS, MAX_QUANTITY, toPublicProduct } = await import("./types");
  type ShopProduct = Parameters<typeof toPublicProduct>[0];

  // --- Manipulierter Storage wird gefiltert, nicht übernommen ---
  {
    raw([
      { productId: 1, quantity: 2 },
      { productId: 0, quantity: 1 }, // ungültige ID
      { productId: -5, quantity: 1 },
      { productId: 2, quantity: 0 }, // Menge < 1
      { productId: 3, quantity: MAX_QUANTITY + 1 }, // Menge > Maximum
      { productId: 4, quantity: 1.5 }, // kein Integer
      { productId: 1, quantity: 9 }, // Duplikat
      { productId: 5, quantity: "3" }, // String → Number(…) = 3, gültig
    ]);
    assert.deepEqual(readCart(), [
      { productId: 1, quantity: 2 },
      { productId: 5, quantity: 3 },
    ]);

    // Preise im Storage sind irrelevant — sie werden nie gelesen.
    raw([{ productId: 7, quantity: 1, priceCents: 1 }]);
    assert.deepEqual(readCart(), [{ productId: 7, quantity: 1 }]);

    // Kaputter/fremder Inhalt räumt den Warenkorb, statt zu werfen.
    storage.setItem("shop-cart", "{nope");
    assert.deepEqual(readCart(), []);
    raw({ productId: 1, quantity: 1 });
    assert.deepEqual(readCart(), []);
  }

  // --- Mengen werden gedeckelt statt überzulaufen ---
  {
    clearCart();
    assert.equal(addToCart(1, 50), true);
    assert.equal(addToCart(1, 80), true);
    assert.deepEqual(readCart(), [{ productId: 1, quantity: MAX_QUANTITY }]);

    setQuantity(1, 5000);
    assert.deepEqual(readCart(), [{ productId: 1, quantity: MAX_QUANTITY }]);
    setQuantity(1, -3);
    assert.deepEqual(readCart(), [{ productId: 1, quantity: 1 }]);

    removeFromCart(1);
    assert.deepEqual(readCart(), []);
  }

  // --- Positionslimit spiegelt MAX_DISTINCT_ITEMS des Checkouts ---
  {
    clearCart();
    for (let id = 1; id <= MAX_ITEMS; id++) assert.equal(addToCart(id, 1), true);
    assert.equal(addToCart(MAX_ITEMS + 1, 1), false, "Position 51 muss abgelehnt werden");
    assert.equal(readCart().length, MAX_ITEMS);
    // Eine BESTEHENDE Position darf trotzdem noch wachsen.
    assert.equal(addToCart(1, 1), true);
    assert.equal(readCart()[0].quantity, 2);
    clearCart();
  }

  // --- Ausverkauft: nur bei Bestandsführung OHNE Nachbestellung ---
  {
    const product = (over: Partial<ShopProduct>): ShopProduct =>
      ({
        id: 1,
        slug: "p",
        sku: "SKU",
        name: "Produkt",
        shortDescription: null,
        description: null,
        imageUrl: null,
        currency: "EUR",
        priceCents: 1000,
        compareAtPriceCents: null,
        vatRate: "19.00",
        inventoryCount: 0,
        trackInventory: true,
        allowBackorder: false,
        isActive: true,
        sortOrder: 0,
        metadata: {},
        createdAt: new Date(),
        updatedAt: new Date(),
        ...over,
      }) as ShopProduct;

    assert.equal(toPublicProduct(product({})).soldOut, true);
    assert.equal(toPublicProduct(product({ allowBackorder: true })).soldOut, false);
    assert.equal(toPublicProduct(product({ trackInventory: false })).soldOut, false);
    assert.equal(toPublicProduct(product({ inventoryCount: 3 })).soldOut, false);

    // Mengenwahl bleibt am Bestand, ohne Bestandsführung am globalen Maximum.
    assert.equal(toPublicProduct(product({ inventoryCount: 3 })).maxQuantity, 3);
    assert.equal(toPublicProduct(product({ inventoryCount: 500 })).maxQuantity, MAX_QUANTITY);
    assert.equal(toPublicProduct(product({ trackInventory: false })).maxQuantity, MAX_QUANTITY);

    // Interne Felder verlassen den Server nicht.
    const publicKeys = Object.keys(toPublicProduct(product({})));
    for (const leaked of ["metadata", "vatRate", "sortOrder", "inventoryCount", "sku"]) {
      assert.ok(!publicKeys.includes(leaked), `${leaked} darf nicht öffentlich sein`);
    }
  }

  console.log("components/shop: alle Checks grün");
}

void main();

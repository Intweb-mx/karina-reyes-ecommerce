import { createAdminProduct, listAdminProducts } from "@/server/store/admin";
import { adminRoute, getStoreAdminDeps } from "@/server/store/admin-http";
import { readJson, storeResponse } from "@/server/store/http";

/** Productos de la tienda con su inventario. */
export async function GET(request: Request) {
  return adminRoute("store_admin_products", request, async () => storeResponse(await listAdminProducts(getStoreAdminDeps())));
}

/** Crea un producto físico (nace oculto). */
export async function POST(request: Request) {
  return adminRoute("store_admin_product_create", request, async (actor) => storeResponse(await createAdminProduct(getStoreAdminDeps(), await readJson(request, 2_000), actor)));
}

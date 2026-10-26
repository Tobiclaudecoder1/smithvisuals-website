import { revalidatePath, revalidateTag } from "next/cache";

export const SEO_TAG = "seo:pages";

export function seoRouteTag(route: string) {
  return `seo:route:${route}`;
}

export function revalidateSeoRoutes(route?: string) {
  revalidateTag(SEO_TAG, "max");
  if (route) {
    revalidateTag(seoRouteTag(route), "max");
    revalidatePath(route);
  }
}

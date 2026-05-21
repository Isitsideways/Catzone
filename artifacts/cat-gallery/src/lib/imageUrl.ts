/**
 * Resolves a photo imageUrl to a usable src attribute value.
 * - Object storage paths (starting with /objects/) are served via the API storage route.
 * - External URLs (http/https) are passed through as-is.
 */
export function resolveImageUrl(imageUrl: string): string {
  if (imageUrl.startsWith("/objects/")) {
    return `/api/storage${imageUrl}`;
  }
  return imageUrl;
}

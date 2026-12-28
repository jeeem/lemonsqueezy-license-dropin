export interface JsonApiPage<T> {
  data: T[];
  links?: { next?: string | null };
  meta?: { page?: { currentPage?: number; lastPage?: number; total?: number } };
}

export async function paginateJsonApi<T>(
  startUrl: string,
  fetchPage: (url: string) => Promise<JsonApiPage<T>>,
): Promise<T[]> {
  const items: T[] = [];
  let url: string | null = startUrl;
  const seen = new Set<string>();

  while (url) {
    if (seen.has(url)) {
      throw new Error(`Pagination loop detected at ${url}`);
    }
    seen.add(url);
    const page = await fetchPage(url);
    items.push(...(page.data ?? []));
    const next = page.links?.next ?? null;
    if (next) {
      url = next;
      continue;
    }
    const current = page.meta?.page?.currentPage;
    const last = page.meta?.page?.lastPage;
    if (current != null && last != null && current < last) {
      const currentUrl: string = url;
      const parsed = new URL(currentUrl);
      parsed.searchParams.set("page[number]", String(current + 1));
      url = parsed.toString();
      continue;
    }
    url = null;
  }

  return items;
}

export function withPageSize(baseUrl: string, size = 100): string {
  const url = new URL(baseUrl);
  if (!url.searchParams.has("page[size]")) {
    url.searchParams.set("page[size]", String(size));
  }
  if (!url.searchParams.has("page[number]")) {
    url.searchParams.set("page[number]", "1");
  }
  return url.toString();
}

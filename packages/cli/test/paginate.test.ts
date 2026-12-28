import { describe, expect, it } from "vitest";
import { paginateJsonApi, withPageSize } from "../src/paginate.js";

describe("paginateJsonApi", () => {
  it("follows links.next until exhausted", async () => {
    const start = withPageSize("https://api.example/v1/license-keys");
    const pages: Record<string, { data: Array<{ id: string }>; links?: { next?: string } }> = {
      [start]: {
        data: [{ id: "1" }],
        links: { next: "https://api.example/page2" },
      },
      "https://api.example/page2": {
        data: [{ id: "2" }],
      },
    };
    const items = await paginateJsonApi(
      start,
      async (url) => pages[url] ?? { data: [] },
    );
    expect(items.map((item) => item.id)).toEqual(["1", "2"]);
  });

  it("falls back to meta.page when next is missing", async () => {
    const items = await paginateJsonApi("https://api.example/items?page[number]=1", async (url) => {
      const page = new URL(url).searchParams.get("page[number]");
      if (page === "1") {
        return { data: [{ id: "a" }], meta: { page: { currentPage: 1, lastPage: 2 } } };
      }
      return { data: [{ id: "b" }], meta: { page: { currentPage: 2, lastPage: 2 } } };
    });
    expect(items.map((item) => item.id)).toEqual(["a", "b"]);
  });
});

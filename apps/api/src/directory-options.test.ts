import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDirectoryOptions } from "../../web/src/shared/directory-options.ts";

test("pencarian opsi meneruskan halaman dan menunjukkan sisa hasil", async () => {
  const paths: string[] = [];
  const fetchPage = async (path: string) => {
    paths.push(path);
    const url = new URL(path, "http://example.test");
    const page = Number(url.searchParams.get("page"));
    return Response.json({ products: Array.from({ length: page === 1 ? 20 : 5 }, (_, id) => ({ id })), page, pageSize: 20, total: 25 });
  };
  const first = await loadDirectoryOptions("products", "gula pasir", 1, fetchPage, async () => "Gagal");
  const second = await loadDirectoryOptions("products", "gula pasir", first.additional.page, fetchPage, async () => "Gagal");
  assert.equal(first.options.length, 20);
  assert.equal(first.hasMore, true);
  assert.equal(second.options.length, 5);
  assert.equal(second.hasMore, false);
  assert.deepEqual(paths, ["/api/products?page=1&search=gula+pasir", "/api/products?page=2&search=gula+pasir"]);
});

test("pencarian opsi menampilkan kesalahan API dan respons tidak valid", async () => {
  await assert.rejects(
    loadDirectoryOptions("customers", "", 1, async () => new Response(null, { status: 500 }), async () => "Server gagal"),
    /Server gagal/,
  );
  await assert.rejects(
    loadDirectoryOptions("customers", "", 1, async () => Response.json({ customers: [], page: 2, pageSize: 20, total: 0 }), async () => "Gagal"),
    /Respons pencarian tidak valid/,
  );
});

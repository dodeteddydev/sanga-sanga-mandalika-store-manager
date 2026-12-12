export async function loadDirectoryOptions<T>(
  kind: "customers" | "products",
  search: string,
  page: number,
  fetchPage: (path: string) => Promise<Response>,
  errorMessage: (response: Response) => Promise<string>,
) {
  const response = await fetchPage(`/api/${kind}?${new URLSearchParams({ page: String(page), search })}`);
  if (!response.ok) throw new Error(await errorMessage(response));
  const data: { customers?: T[]; products?: T[]; page: number; total: number; pageSize: number } = await response.json();
  const options = data[kind];
  if (!Array.isArray(options) || !Number.isInteger(data.page) || data.page !== page
    || !Number.isInteger(data.total) || data.total < 0
    || !Number.isInteger(data.pageSize) || data.pageSize < 1 || options.length > data.pageSize) {
    throw new Error("Respons pencarian tidak valid.");
  }
  return {
    options,
    hasMore: data.page * data.pageSize < data.total,
    additional: { page: data.page + 1 },
  };
}

export type Tab = "beranda" | "penjualan" | "pembeli" | "produk" | "keuangan";

export function NavigationIcon({ tab }: { tab: Tab }) {
  const paths: Record<Tab, string> = {
    beranda: "M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-7h6v7",
    penjualan: "M4 5h16v15H4zM7 3v4M17 3v4M4 10h16M8 14h3M8 17h6",
    pembeli: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17 4a4 4 0 0 1 0 7M20 21v-2a4 4 0 0 0-3-3.87",
    produk: "M12 3 3 7.5v9L12 21l9-4.5v-9L12 3ZM3 7.5l9 4.5 9-4.5M12 12v9",
    keuangan: "M3 7h17a1 1 0 0 1 1 1v11H5a2 2 0 0 1-2-2V7Zm0 0a2 2 0 0 1 2-2h13M16 13h5v3h-5a1.5 1.5 0 0 1 0-3Z",
  };
  return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[tab]} /></svg>;
}

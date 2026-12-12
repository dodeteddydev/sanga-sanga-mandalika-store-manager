export function Pagination({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  return (
    <div className="pagination">
      <p>Halaman {page} dari {Math.max(1, Math.ceil(total / 20))} ({total} data)</p>
      <div className="pagination-actions">
        <button type="button" className="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
        <button type="button" className="secondary" disabled={page * 20 >= total} onClick={() => onPage(page + 1)}>Berikutnya</button>
      </div>
    </div>
  );
}

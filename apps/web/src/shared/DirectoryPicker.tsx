import { useId, useState } from "react";
import type { GroupBase } from "react-select";
import { AsyncPaginate } from "react-select-async-paginate";
import type { LoadOptions } from "react-select-async-paginate";
import { loadDirectoryOptions } from "./directory-options";
import { useToast } from "./toast";
import { request, errorMessage } from "./api";

export function DirectoryPicker<T extends { id: string; name: string }>({ kind, label, value, onChange, describe }: {
  kind: "customers" | "products";
  label: string;
  value: T | null;
  onChange: (value: T | null) => void;
  describe: (value: T) => string;
}) {
  const notify = useToast();
  const inputId = useId();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const loadOptions: LoadOptions<T, GroupBase<T>, { page: number }> = async (query, _loaded, additional) => {
    setError("");
    try {
      return await loadDirectoryOptions<T>(kind, query, additional?.page ?? 1, request, errorMessage);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Pencarian gagal.";
      setError(message);
      notify("error", message);
      throw err;
    }
  };

  return (
    <div className="directory-picker">
      <label htmlFor={inputId}>{label}</label>
      <AsyncPaginate<T, GroupBase<T>, { page: number }, false>
        key={retry}
        className="directory-select"
        inputId={inputId}
        value={value}
        onChange={onChange}
        getOptionValue={(item) => item.id}
        getOptionLabel={describe}
        loadOptions={loadOptions}
        additional={{ page: 1 }}
        debounceTimeout={300}
        clearCacheOnMenuClose
        filterOption={null}
        isClearable
        styles={{
          control: (base, state) => ({
            ...base, minHeight: 54, borderRadius: 12, borderColor: state.isFocused ? "#24644a" : "#91a99b",
            boxShadow: state.isFocused ? "0 0 0 3px #c5e0d0" : "none",
            ":hover": { borderColor: "#24644a" },
          }),
          input: (base) => ({ ...base, color: "#17362b", fontSize: 16 }),
          singleValue: (base) => ({ ...base, whiteSpace: "normal", overflow: "visible", textOverflow: "clip", overflowWrap: "anywhere" }),
          placeholder: (base) => ({ ...base, color: "#536b60" }),
          option: (base, state) => ({
            ...base, padding: "14px 12px", color: state.isSelected ? "#fff" : "#17362b",
            backgroundColor: state.isSelected ? "#24644a" : state.isFocused ? "#e5f1e8" : "#fff",
          }),
          menu: (base) => ({ ...base, zIndex: 5 }),
        }}
        placeholder={`Cari ${label.toLowerCase()}...`}
        loadingMessage={() => "Memuat..."}
        noOptionsMessage={() => error ? "Pencarian gagal." : "Tidak ada hasil."}
        screenReaderStatus={({ count }) => `${count} pilihan tersedia.`}
      />
      {error && <div>
        <p className="error">{error}</p>
        <button type="button" className="secondary" onClick={() => { setError(""); setRetry((current) => current + 1); }}>
          Coba lagi
        </button>
      </div>}
    </div>
  );
}

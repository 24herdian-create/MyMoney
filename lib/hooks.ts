"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const EVENT = "mymoney:changed";

/** Beri tahu semua halaman bahwa data berubah (mis. setelah menambah transaksi). */
export function notifyChange() {
  window.dispatchEvent(new Event(EVENT));
}

/** Menunda perubahan nilai (mis. kotak pencarian) agar tidak query tiap ketukan. */
export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/**
 * Hook sederhana pengambil data: memuat saat pertama, saat deps berubah,
 * dan setiap kali notifyChange() dipanggil.
 */
export function useData<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchRef.current());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
    const h = () => load();
    window.addEventListener(EVENT, h);
    return () => window.removeEventListener(EVENT, h);
  }, [load]);

  return { data, loading, error, reload: load };
}

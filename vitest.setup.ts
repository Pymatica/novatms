import "@testing-library/jest-dom/vitest";

// jsdom under Vitest 4 doesn't always expose a working localStorage; provide a simple stub.
if (!("localStorage" in globalThis) || typeof globalThis.localStorage?.getItem !== "function") {
  const store = new Map<string, string>();
  const mock: Storage = {
    getItem: (k) => (store.has(k) ? store.get(k)! : null),
    setItem: (k, v) => void store.set(k, String(v)),
    removeItem: (k) => void store.delete(k),
    clear: () => store.clear(),
    key: (i) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; },
  };
  Object.defineProperty(globalThis, "localStorage", { value: mock, configurable: true });
}

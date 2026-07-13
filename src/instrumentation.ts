function createServerLocalStorage(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
  };
}

function isBrokenLocalStorage(value: unknown): value is Storage {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Storage).getItem !== "function"
  );
}

export async function register() {
  if (typeof window !== "undefined") {
    return;
  }

  if (
    typeof globalThis.localStorage === "undefined" ||
    isBrokenLocalStorage(globalThis.localStorage)
  ) {
    Object.defineProperty(globalThis, "localStorage", {
      value: createServerLocalStorage(),
      writable: true,
      configurable: true,
    });
  }
}

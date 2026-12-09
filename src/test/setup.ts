import "@testing-library/jest-dom/vitest";
import { webcrypto } from "node:crypto";

// jsdom ships no Web Crypto, so password hashing would throw under test.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", {
    writable: true,
    configurable: true,
    value: webcrypto,
  });
}

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

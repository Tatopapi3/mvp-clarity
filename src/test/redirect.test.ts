import { describe, expect, it } from "vitest";
import { DEFAULT_ALLOWED_ORIGINS, isLocalOrigin, parseAllowedOrigins, resetRedirectUrl, resolveRedirectOrigin, strictOrigin } from "../../supabase/functions/_shared/redirect";

const PROD = "https://mvp-clarity.vercel.app";

describe("strictOrigin", () => {
  it("accepts exact https origins and local http origins", () => {
    expect(strictOrigin(PROD)).toBe(PROD);
    expect(strictOrigin("https://app.example.com:8443")).toBe("https://app.example.com:8443");
    expect(strictOrigin("http://localhost:8080")).toBe("http://localhost:8080");
    expect(strictOrigin("http://127.0.0.1:5173")).toBe("http://127.0.0.1:5173");
    expect(strictOrigin("https://[::1]:8443")).toBe("https://[::1]:8443");
  });

  it("rejects anything that is not exactly an origin", () => {
    for (const bad of [
      `${PROD}/`, `${PROD}/reset-password`, `${PROD}?x=1`, `${PROD}#frag`, "https://MVP-Clarity.vercel.app",
      "https://user:pass@mvp-clarity.vercel.app", "https://mvp-clarity.vercel.app@evil.com", "//evil.com",
      "evil.com", "javascript:alert(1)", "data:text/html,hi", "ftp://mvp-clarity.vercel.app", "null", "", " https://mvp-clarity.vercel.app",
      "http://mvp-clarity.vercel.app", "http://localhost.evil.com", "https://mvp-clarity.vercel.app\\@evil.com",
      "https://*.example.com", "https://1.2.3.4", "https://exa_mple.com", "https://-bad.example.com", "https://example",
    ]) expect(strictOrigin(bad), JSON.stringify(bad)).toBeNull();
    for (const bad of [undefined, null, 42, {}, [], "a".repeat(300)]) expect(strictOrigin(bad as never)).toBeNull();
  });
});

describe("isLocalOrigin", () => {
  it("only matches real localhost hosts", () => {
    expect(isLocalOrigin("http://localhost:3000")).toBe(true);
    expect(isLocalOrigin("http://127.0.0.1")).toBe(true);
    expect(isLocalOrigin("http://localhost.evil.com")).toBe(false);
    expect(isLocalOrigin("http://evil.com/localhost")).toBe(false);
    expect(isLocalOrigin("not a url")).toBe(false);
  });
});

describe("parseAllowedOrigins", () => {
  it("puts configured origins first and always keeps the defaults", () => {
    const list = parseAllowedOrigins(`${PROD}, https://staging.example.com/`);
    expect(list.slice(0, 2)).toEqual([PROD, "https://staging.example.com"]);
    for (const d of DEFAULT_ALLOWED_ORIGINS) expect(list).toContain(d);
  });

  it("normalises case and trailing slashes, and removes duplicates", () => {
    expect(parseAllowedOrigins(`${PROD}, ${PROD}/ ,HTTPS://MVP-CLARITY.VERCEL.APP`, [])).toEqual([PROD]);
  });

  it("drops entries that are not plain https origins", () => {
    const hostile = [
      "https://evil.com/path", "https://evil.com?x=1", "https://user@evil.com", "http://prod.example.com", "javascript:alert(1)", "not a url", "*", "https://*.example.com", "", "   ",
    ].join(",");
    expect(parseAllowedOrigins(hostile, [])).toEqual([]);
    expect(parseAllowedOrigins(`${hostile},${PROD}`, [])).toEqual([PROD]);
  });

  it("works with nothing configured", () => {
    expect(parseAllowedOrigins(undefined)).toEqual(DEFAULT_ALLOWED_ORIGINS);
    expect(parseAllowedOrigins(null)).toEqual(DEFAULT_ALLOWED_ORIGINS);
    expect(parseAllowedOrigins("")).toEqual(DEFAULT_ALLOWED_ORIGINS);
  });
});

describe("resolveRedirectOrigin", () => {
  const allowed = parseAllowedOrigins(PROD);

  it("uses the request origin when it is exactly an allowed origin", () => {
    expect(resolveRedirectOrigin(DEFAULT_ALLOWED_ORIGINS[1], allowed)).toBe(DEFAULT_ALLOWED_ORIGINS[1]);
    expect(resolveRedirectOrigin(PROD, allowed)).toBe(PROD);
  });

  it("allows local development on any port", () => {
    expect(resolveRedirectOrigin("http://localhost:8080", allowed)).toBe("http://localhost:8080");
  });

  it("falls back to the first configured origin for everything else (open-redirect attempts)", () => {
    for (const attack of [
      "https://evil.com", "https://mvp-clarity.vercel.app.evil.com", "https://evil.com/https://mvp-clarity.vercel.app", "https://mvp-clarity.vercel.app@evil.com",
      "https://evil-mvp-clarity.vercel.app", "http://mvp-clarity.vercel.app", `${PROD}/..//evil.com`, "https://mvp-clarity.vercel.app.", null, undefined, "", "null",
    ]) expect(resolveRedirectOrigin(attack as never, allowed), String(attack)).toBe(PROD);
  });

  it("builds the reset URL on the chosen origin", () => {
    expect(resetRedirectUrl(PROD)).toBe(`${PROD}/reset-password`);
  });
});

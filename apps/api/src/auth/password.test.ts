import { describe, expect, it } from "vitest";
import { createSessionToken, hashSessionToken } from "./session.js";
import { hashPassword, verifyPassword } from "./password.js";

describe("password hashing", () => {
  it("hashes with scrypt and verifies the original password", async () => {
    const hash = await hashPassword("RentLens2026");
    expect(hash.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(hash).not.toContain("RentLens2026");
    expect(await verifyPassword("RentLens2026", hash)).toBe(true);
    expect(await verifyPassword("rentlens2026", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });

  it("uses a unique salt for every hash", async () => {
    const a = await hashPassword("SamePassword1");
    const b = await hashPassword("SamePassword1");
    expect(a).not.toBe(b);
    expect(await verifyPassword("SamePassword1", a)).toBe(true);
    expect(await verifyPassword("SamePassword1", b)).toBe(true);
  });

  it("rejects malformed stored hashes instead of throwing", async () => {
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
    expect(await verifyPassword("anything", "scrypt$bad$params$here$zz$yy")).toBe(false);
  });
});

describe("session tokens", () => {
  it("creates opaque tokens and stores only a peppered hash", () => {
    const secret = "test-secret";
    const session = createSessionToken(secret);
    expect(session.token.length).toBeGreaterThanOrEqual(40);
    expect(session.tokenHash).toHaveLength(64);
    expect(session.tokenHash).not.toContain(session.token);
    expect(hashSessionToken(session.token, secret)).toBe(session.tokenHash);
    expect(hashSessionToken(session.token, "other-secret")).not.toBe(session.tokenHash);
    expect(session.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60 * 1000);
    expect(createSessionToken(secret).token).not.toBe(session.token);
  });
});

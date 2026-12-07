// @vitest-environment node
//
// jose's Uint8Array `instanceof` checks fail under jsdom (its global
// Uint8Array is a different realm instance than Node's), so this file
// runs in the plain Node environment instead of the project's jsdom default.
import { test, expect, vi, beforeEach } from "vitest";
import { jwtVerify } from "jose";

const setMock = vi.fn();
const cookiesMock = vi.fn(async () => ({ set: setMock }));

vi.mock("next/headers", () => ({
  cookies: () => cookiesMock(),
}));

import { createSession } from "@/lib/auth";

beforeEach(() => {
  setMock.mockClear();
  cookiesMock.mockClear();
});

test("createSession sets an auth-token cookie with the expected options", async () => {
  const before = Date.now();
  await createSession("user-1", "user@example.com");
  const after = Date.now();

  expect(cookiesMock).toHaveBeenCalledTimes(1);
  expect(setMock).toHaveBeenCalledTimes(1);

  const [cookieName, token, options] = setMock.mock.calls[0];

  expect(cookieName).toBe("auth-token");
  expect(typeof token).toBe("string");
  expect(options).toMatchObject({
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });

  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const expiresAtMs = (options.expires as Date).getTime();
  expect(expiresAtMs).toBeGreaterThanOrEqual(before + sevenDaysMs - 1000);
  expect(expiresAtMs).toBeLessThanOrEqual(after + sevenDaysMs + 1000);
});

test("createSession signs a JWT carrying the userId and email", async () => {
  await createSession("user-42", "person@example.com");

  const [, token] = setMock.mock.calls[0];
  const secret = new TextEncoder().encode(
    process.env.JWT_SECRET || "development-secret-key"
  );
  const { payload } = await jwtVerify(token, secret);

  expect(payload.userId).toBe("user-42");
  expect(payload.email).toBe("person@example.com");
  expect(payload.expiresAt).toBeDefined();
});

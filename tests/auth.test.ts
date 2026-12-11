import { describe, expect, it } from "vitest";

import { learnerSessionAllowed } from "../src/auth/access";
import { hashPassword, verifyPassword } from "../src/auth/password";
import { GENERIC_AUTH_ERROR, GENERIC_SIGNUP, otpSchema, registerSchema, signInSchema } from "../src/auth/validation";

describe("validation", () => {
  it("rejects a short password and a non-email", () => {
    expect(signInSchema.safeParse({ email: "not-an-email", password: "short" }).success).toBe(false);
  });

  it("requires matching passwords", () => {
    const result = registerSchema.safeParse({
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "correct-horse",
      confirmPassword: "other-horse",
      phone: "9876543210",
      organization: "Example",
      jobTitle: "Learner",
      city: "Pune",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a 6 digit code only", () => {
    expect(otpSchema.safeParse({ email: "ada@example.com", otp: "123456" }).success).toBe(true);
    expect(otpSchema.safeParse({ email: "ada@example.com", otp: "12345" }).success).toBe(false);
    expect(otpSchema.safeParse({ email: "ada@example.com", otp: "12345a" }).success).toBe(false);
  });
});

describe("auth responses", () => {
  it("does not say whether an account exists", () => {
    expect(GENERIC_AUTH_ERROR.toLowerCase()).not.toContain("not found");
    expect(GENERIC_AUTH_ERROR.toLowerCase()).not.toContain("no account");
    expect(GENERIC_SIGNUP.toLowerCase()).not.toContain("already");
  });
});

describe("authorization", () => {
  it("denies a missing session", () => {
    expect(learnerSessionAllowed(null)).toBe(false);
    expect(learnerSessionAllowed({ user: {} })).toBe(false);
    expect(learnerSessionAllowed({ user: { id: "user_1" } })).toBe(true);
  });
});

describe("legacy password bridge", () => {
  it("verifies a scrypt hash and rejects a wrong password", async () => {
    const stored = await hashPassword("correct-horse");
    expect(await verifyPassword("correct-horse", stored)).toBe(true);
    expect(await verifyPassword("wrong-horse", stored)).toBe(false);
    expect(await verifyPassword("correct-horse", "plaintext")).toBe(false);
  });
});

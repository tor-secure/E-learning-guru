import { z } from "zod";

export type AuthState = { error?: string; notice?: string; otp?: boolean; email?: string };

export const GENERIC_AUTH_ERROR = "Email or password is incorrect.";
export const GENERIC_SIGNUP = "If this address can be registered, enter the code we emailed you.";

const email = z.string().trim().toLowerCase().email().max(255);
const password = z.string().min(8).max(200);

export const signInSchema = z.object({ email, password });

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(255),
    email,
    password,
    confirmPassword: z.string(),
    phone: z.string().trim().min(8).max(32),
    organization: z.string().trim().min(2).max(255),
    jobTitle: z.string().trim().min(2).max(255),
    city: z.string().trim().min(2).max(255),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const otpSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/),
});

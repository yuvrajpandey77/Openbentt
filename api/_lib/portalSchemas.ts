import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(32, "Username must be at most 32 characters")
  .regex(/^[a-zA-Z0-9._-]+$/, "Username may only use letters, numbers, . _ -");

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128, "Password is too long");

export const signupSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  email: z
    .string()
    .trim()
    .email("Invalid email")
    .max(254)
    .optional()
    .or(z.literal("")),
  displayName: z.string().trim().max(80).optional().or(z.literal("")),
  desktopSession: z.string().trim().min(8).max(128).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(128),
  desktopSession: z.string().trim().min(8).max(128).optional().or(z.literal("")),
});

/** Username or email for password-reset requests. */
export const forgotPasswordSchema = z.object({
  email: z.string().trim().max(254).optional().or(z.literal("")),
  username: z.string().trim().max(32).optional().or(z.literal("")),
  account: z.string().trim().max(254).optional().or(z.literal("")),
}).refine(
  (v) => Boolean((v.account || v.email || v.username || "").trim()),
  { message: "email_or_username_required" }
);

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16).max(256),
  newPassword: passwordSchema,
  desktopSession: z.string().trim().min(8).max(128).optional().or(z.literal("")),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(128),
  confirm: z.literal("DELETE"),
});

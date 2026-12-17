import { z } from "zod";

export const createEmployeeSchema = z.object({
  name: z
    .string({ message: "Full name is required." })
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z
    .string({ message: "Work email is required." })
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid work email address.")),
  department: z
    .string({ message: "Department is required." })
    .trim()
    .min(2, "Department must be at least 2 characters.")
    .max(60, "Department must be 60 characters or fewer."),
  jobTitle: z
    .string({ message: "Job title is required." })
    .trim()
    .min(2, "Job title must be at least 2 characters.")
    .max(80, "Job title must be 80 characters or fewer."),
  employeeCode: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : undefined))
    .refine(
      (v) => v === undefined || /^[A-Z0-9][A-Z0-9_-]{1,23}$/.test(v),
      "Use 2–24 letters, numbers, hyphens, or underscores (e.g. CG-021).",
    ),
  joinedAt: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .refine(
      (v) => v === undefined || !Number.isNaN(Date.parse(v)),
      "Enter a valid join date.",
    ),
  passcode: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .refine(
      (v) => v === undefined || (v.length >= 4 && v.length <= 64),
      "Passcode must be between 4 and 64 characters.",
    ),
});

export type CreateEmployeeBody = z.infer<typeof createEmployeeSchema>;

export function computeAvatarInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "TM";
}

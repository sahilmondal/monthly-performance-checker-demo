import { z } from "zod";

export const roleSchema = z.enum(["manager", "employee"]);
export type Role = z.infer<typeof roleSchema>;

export const personaLoginSchema = z.object({
  mode: z.literal("persona"),
  userId: z.uuid("Please choose a demo user."),
  expectedRole: roleSchema.optional(),
});

export const credentialsLoginSchema = z.object({
  mode: z.literal("credentials"),
  email: z.email("Enter a valid email address.").transform((v) => v.toLowerCase()),
  passcode: z.string().min(1, "Enter your passcode."),
  expectedRole: roleSchema,
});

export const loginBodySchema = z.discriminatedUnion("mode", [
  personaLoginSchema,
  credentialsLoginSchema,
]);

export type LoginBody = z.infer<typeof loginBodySchema>;
export type PersonaLoginBody = z.infer<typeof personaLoginSchema>;
export type CredentialsLoginBody = z.infer<typeof credentialsLoginSchema>;

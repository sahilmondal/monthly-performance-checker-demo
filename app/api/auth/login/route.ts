import { errorResponse, HttpError, ok, parseJsonBody } from "@/lib/api/response";
import { setSessionCookie } from "@/lib/auth/session";
import { getUserByEmail, getUserById } from "@/lib/data/queries";
import { loginBodySchema } from "@/lib/validators/auth";
import type { User } from "@/db/schema";

function publicUser(user: User) {
  return {
    id: user.id,
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    jobTitle: user.jobTitle,
    avatarInitials: user.avatarInitials,
    employeeCode: user.employeeCode,
  };
}

export async function POST(request: Request) {
  try {
    const body = loginBodySchema.parse(await parseJsonBody(request));

    let user: User | null = null;
    if (body.mode === "persona") {
      user = await getUserById(body.userId);
      if (!user) {
        throw new HttpError("user_not_found", "That demo user no longer exists.", 404);
      }
      if (body.expectedRole && user.role !== body.expectedRole) {
        throw new HttpError(
          "role_mismatch",
          "Please use the correct sign-in screen for this account.",
          403,
        );
      }
    } else {
      user = await getUserByEmail(body.email);
      if (!user || user.demoPasscode !== body.passcode) {
        throw new HttpError("invalid_credentials", "Email or passcode is incorrect.", 401);
      }
      if (user.role !== body.expectedRole) {
        throw new HttpError(
          "role_mismatch",
          "Please use the correct sign-in screen for this account.",
          403,
        );
      }
    }

    await setSessionCookie({
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      department: user.department,
      jobTitle: user.jobTitle,
      avatarInitials: user.avatarInitials,
    });

    return ok({
      user: publicUser(user),
      redirectTo: user.role === "manager" ? "/manager" : "/employee",
    });
  } catch (error) {
    return errorResponse(error);
  }
}

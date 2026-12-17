import { connection } from "next/server";

import { errorResponse, ok } from "@/lib/api/response";
import { listAllUsers } from "@/lib/data/queries";

/**
 * Public demo persona picker data for the login screens.
 * Never exposes demoPasscode.
 */
export async function GET() {
  try {
    await connection(); // opt out of static prerendering (cacheComponents)
    const all = await listAllUsers();
    const toPublic = (u: (typeof all)[number]) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department,
      jobTitle: u.jobTitle,
      avatarInitials: u.avatarInitials,
      employeeCode: u.employeeCode,
    });

    const managers = all
      .filter((u) => u.role === "manager")
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(toPublic);
    const employees = all
      .filter((u) => u.role === "employee")
      .sort(
        (a, b) =>
          a.department.localeCompare(b.department) || a.name.localeCompare(b.name),
      )
      .map(toPublic);

    // `users` superset: tolerant frontend normalizers look for a combined list.
    return ok({ managers, employees, users: [...managers, ...employees] });
  } catch (error) {
    return errorResponse(error);
  }
}

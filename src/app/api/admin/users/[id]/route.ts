import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";

const updateUserSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().min(5, "A reason (at least 5 characters) is required").max(400),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { id } = await params;

    const body = await request.json();
    const data = updateUserSchema.parse(body);

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!target) {
      throw new ApiError(404, "User not found.", "NOT_FOUND");
    }

    if (!data.isActive) {
      if (target.id === adminUser.id) {
        throw new ApiError(
          400,
          "You cannot deactivate your own Super Admin account.",
          "SELF_DEACTIVATION_BLOCKED"
        );
      }
      if (target.role === "SUPER_ADMIN") {
        const remainingAdmins = await prisma.user.count({
          where: { role: "SUPER_ADMIN", isActive: true, id: { not: target.id } },
        });
        if (remainingAdmins < 1) {
          throw new ApiError(
            400,
            "Cannot deactivate the last active Super Admin account.",
            "LAST_SUPER_ADMIN_PROTECTED"
          );
        }
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: data.isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: data.isActive ? "USER_REACTIVATED" : "USER_DEACTIVATED",
      entityType: "User",
      entityId: target.id,
      reason: data.reason,
      beforeJson: { isActive: target.isActive, role: target.role },
      afterJson: { isActive: data.isActive, role: target.role },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

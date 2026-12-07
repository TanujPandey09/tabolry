import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await params;

    const existing = await prisma.adminNotification.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Notification not found", "NOT_FOUND");

    const updated = await prisma.adminNotification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });

    return NextResponse.json({ notification: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

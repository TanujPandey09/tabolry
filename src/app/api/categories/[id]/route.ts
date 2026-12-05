import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantContext, handleApiError, ApiError } from "@/lib/tenant";
import { updateCategorySchema } from "@/lib/validators";
import { revalidateMenuCache } from "@/lib/menu-cache";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireRestaurantContext();
    const { id } = await params;

    const existing = await prisma.category.findFirst({
      where: { id, restaurantId: ctx.restaurant.id },
    });

    if (!existing) {
      throw new ApiError(404, "Category not found.", "NOT_FOUND");
    }

    const body = await request.json();
    const data = updateCategorySchema.parse(body);

    const category = await prisma.category.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.menuSection !== undefined && {
          menuSection:
            data.menuSection && data.menuSection !== "ALL_DAY"
              ? data.menuSection
              : null,
        }),
        ...(data.availableFrom !== undefined && {
          availableFrom: data.availableFrom?.trim() || null,
        }),
        ...(data.availableUntil !== undefined && {
          availableUntil: data.availableUntil?.trim() || null,
        }),
        ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: { _count: { select: { menuItems: true } } },
    });

    revalidateMenuCache(ctx.restaurant.slug);
    return NextResponse.json({ category });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireRestaurantContext();
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const reassignTo = searchParams.get("reassignTo")?.trim() || null;

    const existing = await prisma.category.findFirst({
      where: { id, restaurantId: ctx.restaurant.id },
    });

    if (!existing) {
      throw new ApiError(404, "Category not found.", "NOT_FOUND");
    }

    if (reassignTo) {
      if (reassignTo === existing.id) {
        throw new ApiError(400, "Choose a different category for reassignment.", "INVALID_TARGET");
      }
      const target = await prisma.category.findFirst({
        where: { id: reassignTo, restaurantId: ctx.restaurant.id },
        select: { id: true },
      });
      if (!target) {
        throw new ApiError(404, "Target category not found.", "TARGET_NOT_FOUND");
      }

      await prisma.$transaction(async (tx) => {
        await tx.menuItem.updateMany({
          where: { restaurantId: ctx.restaurant.id, categoryId: existing.id },
          data: { categoryId: target.id },
        });
        await tx.category.delete({ where: { id: existing.id } });
      });
    } else {
      // MenuItems referencing this category safely have categoryId set to null (onDelete: SetNull)
      await prisma.category.delete({
        where: { id: existing.id },
      });
    }

    revalidateMenuCache(ctx.restaurant.slug);
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantContext, handleApiError } from "@/lib/tenant";

export const dynamic = "force-dynamic";

interface DishAggRow {
  dish_name: string;
  category_name: string;
  quantity: bigint;
  revenue: string | number;
  orders_count: bigint;
  last_ordered_at: Date;
}

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "today"; // today | week | month | all

    const now = new Date();
    let startDate: Date;

    if (period === "week") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    } else if (period === "month") {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    } else if (period === "all") {
      startDate = new Date(2020, 0, 1);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    // Aggregate directly in PostgreSQL instead of streaming all order & item rows into Node
    const rows = await prisma.$queryRaw<DishAggRow[]>`
      SELECT
        MIN(oi."name") AS dish_name,
        COALESCE(MIN(c."name"), 'Main Menu') AS category_name,
        SUM(oi."quantity")::bigint AS quantity,
        SUM(oi."subtotal")::double precision AS revenue,
        COUNT(oi."id")::bigint AS orders_count,
        MAX(o."createdAt") AS last_ordered_at
      FROM "OrderItem" oi
      INNER JOIN "Order" o ON o."id" = oi."orderId"
      LEFT JOIN "MenuItem" mi ON mi."id" = oi."menuItemId"
      LEFT JOIN "Category" c ON c."id" = mi."categoryId"
      WHERE o."restaurantId" = ${ctx.restaurant.id}
        AND o."createdAt" >= ${startDate}
        AND o."status" <> 'CANCELLED'::"OrderStatus"
      GROUP BY LOWER(TRIM(oi."name"))
      ORDER BY quantity DESC, revenue DESC
    `;

    const categoryMap = new Map<
      string,
      { categoryName: string; quantity: number; revenue: number }
    >();

    let totalDishesSold = 0;
    let totalDishRevenue = 0;

    const dishList = rows.map((row) => {
      const quantity = Number(row.quantity);
      const revenue = Number(row.revenue || 0);
      const ordersCount = Number(row.orders_count);
      const categoryName = row.category_name || "Main Menu";

      totalDishesSold += quantity;
      totalDishRevenue += revenue;

      const catKey = categoryName.trim().toLowerCase();
      const existingCat = categoryMap.get(catKey);
      if (existingCat) {
        existingCat.quantity += quantity;
        existingCat.revenue += revenue;
      } else {
        categoryMap.set(catKey, {
          categoryName,
          quantity,
          revenue,
        });
      }

      return {
        name: row.dish_name,
        categoryName,
        quantity,
        revenue,
        ordersCount,
        lastOrderedAt: row.last_ordered_at,
        revenueFormatted: `₹${revenue.toFixed(2)}`,
      };
    });

    const categoryList = Array.from(categoryMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .map((cat) => ({
        ...cat,
        revenueFormatted: `₹${cat.revenue.toFixed(2)}`,
      }));

    return NextResponse.json({
      period,
      totalDishesSold,
      totalDishRevenue,
      categories: categoryList,
      dishes: dishList,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

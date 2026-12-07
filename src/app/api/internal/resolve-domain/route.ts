import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const host = searchParams
    .get("host")
    ?.trim()
    .toLowerCase()
    .replace(/:\d+$/, "");

  if (!host || host.length > 253) {
    return NextResponse.json({ slug: null }, { status: 400 });
  }

  const entitlement = await prisma.tenantEntitlement.findFirst({
    where: {
      customDomain: host,
      canUseCustomDomain: true,
      customDomainStatus: "VERIFIED",
      restaurant: { status: "ACTIVE" },
    },
    select: {
      restaurant: { select: { slug: true } },
    },
  });

  return NextResponse.json(
    { slug: entitlement?.restaurant.slug ?? null },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}

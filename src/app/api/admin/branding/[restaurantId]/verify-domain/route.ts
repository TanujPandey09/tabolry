import dns from "node:dns/promises";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { sendTemplatedEmail } from "@/lib/email";

const ACCEPTED_CNAME_SUFFIXES = [
  "vercel-dns.com",
  "cname.vercel-dns.com",
  "tablory.online",
];

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { restaurantId } = await params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        entitlement: true,
        memberships: {
          where: { role: "OWNER" },
          take: 1,
          include: { user: { select: { name: true, email: true } } },
        },
      },
    });
    if (!restaurant) throw new ApiError(404, "Restaurant not found", "NOT_FOUND");
    const domain = restaurant.entitlement?.customDomain?.trim().toLowerCase();
    if (!domain) {
      throw new ApiError(400, "No custom domain configured for this restaurant.", "NO_CUSTOM_DOMAIN");
    }

    const customTarget = process.env.CUSTOM_DOMAIN_CNAME_TARGET?.trim().toLowerCase();
    const validTargets = customTarget
      ? [customTarget, ...ACCEPTED_CNAME_SUFFIXES]
      : ACCEPTED_CNAME_SUFFIXES;

    let cnameRecords: string[] = [];
    let dnsError: string | null = null;

    try {
      cnameRecords = await dns.resolveCname(domain);
    } catch (err) {
      dnsError = err instanceof Error ? err.message : "DNS CNAME lookup failed";
    }

    const matchedCname = cnameRecords.some((rec) => {
      const normalized = rec.toLowerCase().replace(/\.$/, "");
      return validTargets.some(
        (target) => normalized === target || normalized.endsWith(`.${target}`)
      );
    });

    let vercelRegistered = false;
    let vercelNote: string | null = null;

    if (matchedCname) {
      const vercelToken = process.env.VERCEL_API_TOKEN?.trim();
      const vercelProjectId = process.env.VERCEL_PROJECT_ID?.trim();
      if (vercelToken && vercelProjectId) {
        try {
          const vRes = await fetch(
            `https://api.vercel.com/v10/projects/${encodeURIComponent(vercelProjectId)}/domains`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${vercelToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ name: domain }),
            }
          );
          if (vRes.ok || vRes.status === 409) {
            vercelRegistered = true;
          } else {
            const vErr = (await vRes.json().catch(() => ({}))) as { error?: { message?: string } };
            vercelNote = vErr.error?.message || `Vercel API returned ${vRes.status}`;
          }
        } catch (err) {
          vercelNote = err instanceof Error ? err.message : "Vercel domain registration failed";
        }
      }
    }

    const verified = matchedCname;
    const errorReason = verified
      ? null
      : dnsError
        ? `CNAME lookup failed (${dnsError}). Point ${domain} CNAME to cname.vercel-dns.com.`
        : `Found CNAME [${cnameRecords.join(", ") || "none"}], expected cname.vercel-dns.com.`;

    const updated = await prisma.tenantEntitlement.update({
      where: { restaurantId },
      data: {
        customDomainStatus: verified ? "VERIFIED" : "FAILED",
        customDomainVerifiedAt: verified ? new Date() : null,
        customDomainError: errorReason,
        updatedBy: adminUser.email,
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: verified ? "CUSTOM_DOMAIN_VERIFIED" : "CUSTOM_DOMAIN_VERIFICATION_FAILED",
      entityType: "TenantEntitlement",
      entityId: updated.id,
      restaurantId,
      outcome: verified ? "SUCCESS" : "FAILURE",
      afterJson: {
        domain,
        cnameRecords,
        vercelRegistered,
        vercelNote,
        errorReason,
      },
    });

    const owner = restaurant.memberships[0]?.user;
    if (owner?.email) {
      void sendTemplatedEmail({
        templateKey: verified ? "CUSTOM_DOMAIN_VERIFIED" : "CUSTOM_DOMAIN_FAILED",
        to: owner.email,
        restaurantId,
        allowRetry: true,
        variables: {
          ownerName: owner.name || "Partner",
          restaurantName: restaurant.name,
          customDomain: domain,
        },
      }).catch(() => {});
    }

    return NextResponse.json({
      verified,
      domain,
      cnameRecords,
      vercelRegistered,
      vercelNote,
      error: errorReason,
      entitlement: updated,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

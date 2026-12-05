import { redirect } from "next/navigation";
import { getDashboardLayoutContext } from "@/lib/tenant";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";

const OWNER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "LayoutDashboard", group: "Workspace" },
  { href: "/dashboard/orders", label: "Live Orders", icon: "ShoppingBag", group: "Workspace" },
  { href: "/dashboard/menu", label: "Menu Management", icon: "UtensilsCrossed", group: "Menu & Service" },
  { href: "/dashboard/categories", label: "Menu Categories", icon: "FolderTree", group: "Menu & Service" },
  { href: "/dashboard/tables", label: "Tables & QR Codes", icon: "Table2", group: "Menu & Service" },
  { href: "/dashboard/appearance", label: "Menu Appearance", icon: "Palette", group: "Menu & Service" },
  { href: "/dashboard/analytics", label: "Analytics", icon: "BarChart3", group: "Insights" },
  { href: "/dashboard/profile", label: "Restaurant Profile", icon: "Store", group: "Management" },
  { href: "/dashboard/billing", label: "Billing", icon: "CreditCard", group: "Management" },
  { href: "/dashboard/settings", label: "Settings", icon: "Settings", group: "Management" },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const layoutCtx = await getDashboardLayoutContext();
  if (!layoutCtx) {
    redirect("/login");
  }

  const { user, activeMembership } = layoutCtx;

  if (!activeMembership) {
    if (user.role === "SUPER_ADMIN") {
      redirect("/admin");
    }
    redirect("/onboarding");
  }

  const rest = activeMembership.restaurant;

  return (
    <DashboardShell
      brandTitle={rest.name}
      brandBadge="Restaurant"
      brandLogoUrl={rest.logoUrl}
      orderingEnabled={rest.menuMode === "ORDERING"}
      navItems={OWNER_NAV}
      userName={user.name}
      userEmail={user.email}
      publicMenuUrl={`/menu/${rest.slug}`}
      enableNotifications={true}
      restaurantMeta={{
        id: rest.id,
        name: rest.name,
        slug: rest.slug,
        currency: rest.currency,
        timezone: rest.timezone,
        phone: rest.phone,
        address: rest.address,
        isPublished: rest.isPublished,
      }}
    >
      {children}
    </DashboardShell>
  );
}

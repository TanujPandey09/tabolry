import { redirect } from "next/navigation";
import { getDashboardLayoutContext } from "@/lib/tenant";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";

const OWNER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/dashboard/orders", label: "Live Orders", icon: "ShoppingBag" },
  { href: "/dashboard/profile", label: "Restaurant Profile", icon: "Store" },
  { href: "/dashboard/categories", label: "Menu Categories", icon: "FolderTree" },
  { href: "/dashboard/menu", label: "Menu Management", icon: "UtensilsCrossed" },
  { href: "/dashboard/tables", label: "Tables & QR Codes", icon: "Table2" },
  { href: "/dashboard/appearance", label: "Menu Appearance", icon: "Palette" },
  { href: "/dashboard/analytics", label: "Scan Analytics", icon: "BarChart3" },
  { href: "/dashboard/billing", label: "Billing", icon: "CreditCard" },
  { href: "/dashboard/settings", label: "Settings", icon: "Settings" },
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
        isPublished: rest.isPublished,
      }}
    >
      {children}
    </DashboardShell>
  );
}

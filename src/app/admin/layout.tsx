import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/tenant";
import { hasVerifiedAdminMfaCookie } from "@/lib/admin-mfa";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";

// Complete, production-backed Super Admin navigation (100% functional routes — zero dead links)
const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "ShieldCheck", group: "Workspace" },
  { href: "/admin/restaurants", label: "Restaurants", icon: "Building2", group: "Workspace" },
  { href: "/admin/users", label: "Users & RBAC", icon: "Users", group: "Workspace" },

  { href: "/admin/billing", label: "Billing & Revenue", icon: "BarChart3", group: "Revenue" },
  { href: "/admin/plans", label: "Plans & Pricing", icon: "CreditCard", group: "Revenue" },

  { href: "/admin/branding", label: "Branding & White Label", icon: "Palette", group: "Branding" },

  { href: "/admin/email-templates", label: "Email Templates", icon: "Mail", group: "Communication" },
  { href: "/admin/email-automations", label: "Email Automations", icon: "BarChart3", group: "Communication" },
  { href: "/admin/emails", label: "Email Logs", icon: "LayoutDashboard", group: "Communication" },
  { href: "/admin/support", label: "Support Inbox", icon: "Info", group: "Communication" },
  { href: "/admin/announcements", label: "Announcements", icon: "ShieldCheck", group: "Communication" },
  { href: "/admin/communication-settings", label: "Communication Settings", icon: "Settings", group: "Communication" },

  { href: "/admin/system", label: "System Health", icon: "Settings", group: "Operations & Security" },
  { href: "/admin/security", label: "Security & MFA", icon: "ShieldCheck", group: "Operations & Security" },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: "Shield", group: "Operations & Security" },
  { href: "/admin/platform", label: "Platform Control", icon: "LayoutDashboard", group: "Operations & Security" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }
  if (user.mfaEnabled && !(await hasVerifiedAdminMfaCookie(user.id))) {
    redirect("/admin-mfa");
  }

  return (
    <DashboardShell
      brandTitle="Tablory Admin"
      brandBadge="Platform Console"
      navItems={ADMIN_NAV}
      userName={user.name}
      userEmail={user.email}
      publicMenuUrl={null}
      enableNotifications={false}
    >
      {children}
    </DashboardShell>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, CreditCard, ScrollText, Settings } from "lucide-react";

export function AppSidebar() {
  const pathname = usePathname();

  const routes = [
    {
      href: "/",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      href: "/transactions",
      label: "Transactions",
      icon: CreditCard,
    },
    {
      href: "/logs",
      label: "API Logs",
      icon: ScrollText,
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings,
    },
  ];

  return (
    <nav className="grid items-start gap-2">
      {routes.map((route) => (
        <Link
          key={route.href}
          href={route.href}
          // The App Router matches against the root path: '/' is always active on the dashboard.
          // We use the full pathname check for accurate highlighting.
          className={cn(
            "group flex items-center rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
            pathname === route.href ? "bg-accent text-accent-foreground" : "text-muted-foreground"
          )}
        >
          <route.icon className="mr-2 h-4 w-4" />
          <span>{route.label}</span>
        </Link>
      ))}
    </nav>
  );
}
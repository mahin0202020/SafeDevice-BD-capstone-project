"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const baseLinks = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/imei", label: "IMEI Checker" },
  { href: "/dashboard/report", label: "Report Lost Device" },
  { href: "/dashboard/reports", label: "My Reports" },
  { href: "/dashboard/gd", label: "AI GD Screening" },
  { href: "/dashboard/transfers", label: "Ownership Transfer" },
  { href: "/dashboard/help", label: "Victim Help Center" },
  { href: "/dashboard/stations", label: "Police Stations Map" },
  { href: "/dashboard/how-it-works", label: "How SafeDevice Works" },
  { href: "/dashboard/demo", label: "Demo Data Setup" },
  { href: "/dashboard/profile", label: "My Profile" },
];

export default function SidebarNav({ isAdmin }: { isAdmin: boolean }) {
  const links = isAdmin ? [...baseLinks, { href: "/dashboard/admin", label: "Admin Dashboard" }] : baseLinks;
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={path === l.href ? "page" : undefined}
          className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
            path === l.href
              ? "bg-navy text-white"
              : l.href === "/dashboard/admin"
              ? "text-alert hover:bg-alert-tint"
              : "text-navy hover:bg-navy-tint"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

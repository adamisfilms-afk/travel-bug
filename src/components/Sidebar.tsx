"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GlobeMark, ScribbleIcon, ScribbleRing, type ScribbleIconName } from "@/components/brand/Scribbles";
import { useAccountInfo } from "@/lib/auth";

const TOP: { href: string; label: string; icon: ScribbleIconName }[] = [
  { href: "/flights", label: "Flights", icon: "flights" },
  { href: "/stays", label: "Stays", icon: "stays" },
  { href: "/guides", label: "City Guides", icon: "guides" },
];

/**
 * A sidebar link: the icon drawn in pen, with a scribbled ring round it for the page you're on
 * (dark green; lime on the dark City Guides sidebar) and a faint one on hover.
 */
function NavItem({
  href,
  label,
  children,
  active,
  dark,
  onGo,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
  active: boolean;
  dark: boolean;
  onGo: (href: string) => void;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={active ? "page" : undefined}
      onClick={() => onGo(href)}
      className="group relative grid place-items-center size-11 md:size-12"
    >
      {/* No fade: the ring moves to the new page the moment you click (a fade made the old one flicker) */}
      <ScribbleRing
        className={clsx(
          "pointer-events-none absolute -inset-1 size-[calc(100%+0.5rem)]",
          active ? clsx("opacity-100", dark ? "text-guide-active" : "text-ink") : "opacity-0 group-hover:opacity-25",
        )}
      />
      <span className="relative">{children}</span>
    </Link>
  );
}

export function Sidebar() {
  const path = usePathname();
  const account = useAccountInfo();
  // The page you've just clicked shows as current straight away, before it has finished loading
  const [going, setGoing] = useState<string | null>(null);
  useEffect(() => setGoing(null), [path]);
  const here = going ?? path;
  const on = (href: string) => here === href || here.startsWith(href + "/");
  // City Guides has its own dark theme (switches with the page itself, not on click)
  const dark = path === "/guides" || path.startsWith("/guides/");
  const icon = "block size-[26px] md:size-[28px]";
  return (
    <aside
      className={clsx(
        // Phones: a tab bar along the bottom. Tablets and up: the sidebar on the left.
        "fixed z-40 flex items-center",
        "inset-x-0 bottom-0 h-[calc(60px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] px-2 justify-around border-t",
        "md:inset-x-auto md:inset-y-0 md:left-0 md:h-auto md:w-[84px] md:flex-col md:justify-start md:px-0 md:pb-8 md:pt-7 md:border-t-0 md:border-r",
        dark ? "sidebar-dark bg-guide-bg text-guide-ink border-white/10" : "border-line bg-canvas text-ink",
      )}
    >
      {/* Home: the logo's globe (the gradient orb belongs to the AI assistant) */}
      {/* Home is also where your trips are, so it stays current inside a trip's planner */}
      <NavItem href="/home" label="Home · your trips" active={on("/home") || on("/trips")} dark={dark} onGo={setGoing}>
        <GlobeMark className="block w-[34px] md:w-[40px] h-auto" />
      </NavItem>
      <nav className="contents md:flex md:mt-6 md:flex-col md:gap-3">
        {TOP.map((i) => (
          <NavItem key={i.href} href={i.href} label={i.label} active={on(i.href)} dark={dark} onGo={setGoing}>
            <ScribbleIcon name={i.icon} className={icon} />
          </NavItem>
        ))}
      </nav>
      <nav className="contents md:flex md:mt-auto md:flex-col md:gap-3">
        {account.isAdmin && (
          <NavItem href="/admin" label="Admin" active={on("/admin")} dark={dark} onGo={setGoing}>
            <ScribbleIcon name="admin" className={icon} />
          </NavItem>
        )}
        <NavItem href="/settings" label="Settings" active={on("/settings")} dark={dark} onGo={setGoing}>
          <ScribbleIcon name="settings" className={icon} />
        </NavItem>
      </nav>
    </aside>
  );
}

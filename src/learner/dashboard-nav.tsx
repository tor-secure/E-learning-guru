"use client";

import { useEffect, useState } from "react";

const links = [
  { href: "#welcome", label: "Welcome" },
  { href: "#courses", label: "My courses" },
  { href: "#progress", label: "Progress" },
  { href: "#continue", label: "Continue" },
  { href: "#activity", label: "Activity" },
  { href: "#achievements", label: "Achievements" },
  { href: "#discover", label: "Discover" },
  { href: "#profile", label: "Profile" },
  { href: "#help", label: "Help" },
];

export function DashboardNav() {
  const [current, setCurrent] = useState("#welcome");

  useEffect(() => {
    const sync = () => setCurrent(window.location.hash || "#welcome");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <nav className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Dashboard">
      {links.map((link) => {
        const active = current === link.href;
        return (
          <a
            key={link.href}
            href={link.href}
            aria-current={active ? "true" : undefined}
            className={`shrink-0 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              active ? "bg-white text-[#0b3d3a]" : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {link.label}
          </a>
        );
      })}
    </nav>
  );
}

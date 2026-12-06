"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Orbit } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { navSections, bottomNavItems } from "./nav-items";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "./theme-toggle";

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const sections = [...navSections, { title: "Configurações", items: bottomNavItems }];

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur md:hidden">
      <Link href="/dashboard" className="flex items-center gap-2">
        <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Orbit className="size-3.5" />
        </div>
        <span className="text-sm font-semibold tracking-tight">LifeOS</span>
      </Link>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Abrir menu">
            <Menu className="size-5" />
          </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle className="flex items-center gap-2 text-left">
              <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Orbit className="size-3.5" />
              </div>
              LifeOS
            </SheetTitle>
          </SheetHeader>
          <nav className="space-y-4 p-3">
            {sections.map((section) => (
              <div key={section.title} className="space-y-1">
                <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {section.title}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                        active
                          ? "bg-accent text-accent-foreground font-medium"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

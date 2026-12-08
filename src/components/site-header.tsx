"use client";

import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { AuthSessionData } from "@/types/auth";
import Link from "next/link";
import { GoSidebarCollapse } from "react-icons/go";
import { BrandLogo } from "./brand/logo";
import { NavUser } from "./nav-user";

export function SiteHeader({ userData }: { userData: AuthSessionData }) {
  const { toggleSidebar } = useSidebar();

  return (
    <header className="bg-chrome text-chrome-foreground border-b border-chrome-foreground/10 sticky top-0 z-50 flex w-full items-center h-(--header-height)">
      <div className="flex w-full items-center gap-2 px-4">
        <Button className="p-0 m-0 hover:bg-chrome-foreground/10 hover:text-chrome-foreground" variant="ghost" size="icon" onClick={toggleSidebar}>
          <GoSidebarCollapse size={24} />
        </Button>
        <Link href="/" aria-label="Scoutly home" className="ml-6">
          <BrandLogo tone="light" size="sm" />
        </Link>

        <div className="ml-auto flex items-center gap-1">
          <div>
            {/*{isSubscribed ? (
              <span className="size-2 bg-green-800 rounded-full block" />
            ) : (
              <span className="size-2 bg-red-900 rounded-full block" />
            )}*/}
          </div>
          <NavUser user={userData} />
        </div>
      </div>
    </header>
  );
}

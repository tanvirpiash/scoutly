"use client";

import * as React from "react";

import { NavMain } from "@/components/nav-main";
import { Sidebar, SidebarContent } from "@/components/ui/sidebar";
import { HomeIcon } from "lucide-react";
import { FiDollarSign } from "react-icons/fi";
import { IoSettingsOutline } from "react-icons/io5";
import { RiGroupLine } from "react-icons/ri";
import { TfiBriefcase } from "react-icons/tfi";

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/",
      icon: HomeIcon,
    },
    {
      title: "Media",
      url: "/media",
      icon: RiGroupLine,
    },
    {
      title: "Leads",
      url: "/leads",
      icon: TfiBriefcase,
    },
    {
      title: "Billing",
      url: "#",
      icon: FiDollarSign,
      items: [
        {
          title: "Regular Payment",
          url: "/billing/regular-payment",
        },
        {
          title: "Bonus Payment",
          url: "/billing/bonus-payment",
        },
        {
          title: "Cash Payment",
          url: "/billing/cash-payment",
        },
        {
          title: "Payment History",
          url: "/billing/payment-history",
        },
      ],
    },
    {
      title: "Settings",
      url: "/settings",
      icon: IoSettingsOutline,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" className="top-(--header-height) h-[calc(100svh-var(--header-height))]!" {...props}>
      <SidebarContent className="bg-chrome">
        <NavMain items={data.navMain} />
      </SidebarContent>
    </Sidebar>
  );
}

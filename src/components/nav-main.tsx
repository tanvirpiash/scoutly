"use client";

import { ChevronRight } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconType } from "react-icons/lib";
import { useState } from "react";

export function NavMain({
  items,
}: {
  items: {
    title: string;
    url: string;
    icon: IconType;
    isActive?: boolean;
    items?: {
      title: string;
      url: string;
    }[];
  }[];
}) {
  const pathname = usePathname();
  const { toggleSidebar, isMobile, open } = useSidebar();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <SidebarGroup className='p-0 m-0 py-8'>
      <p className='eyebrow px-6 pb-3 text-chrome-foreground/45 group-data-[collapsible=icon]:hidden'>Navigate</p>
      <SidebarMenu className='gap-1'>
        {items.map((item) => (
          <Collapsible
            key={item.title}
            open={isOpen}
            onOpenChange={setIsOpen}
            render={<SidebarMenuItem className='px-3' />}
          >
            {(() => {
              // A parent (Billing) counts as active while one of its pages is open.
              const active = item.items?.length
                ? item.items.some((sub) => sub.url === pathname)
                : item.url === pathname;
              return (
                <SidebarMenuButton
                  className={`h-11 rounded-md transition-colors focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center ${
                    active
                      ? "bg-chrome-foreground/10 hover:bg-chrome-foreground/12"
                      : "hover:bg-chrome-foreground/6"
                  }`}
                  size='lg'
                  isActive={active}
                  tooltip={item.title}
                  render={
                    <Link
                      className='relative flex items-center gap-3'
                      href={item.url}
                      onClick={(e) => {
                        if (item.items?.length) {
                          e.preventDefault();
                          setIsOpen(!isOpen);
                          if (!open) {
                            toggleSidebar();
                          }
                        }
                      }}
                    />
                  }
                >
                  {/* Terracotta marker on the active row, like a flag on the map. */}
                  <span
                    aria-hidden
                    className={`absolute left-0 top-2.5 bottom-2.5 w-[3px] bg-brand-accent transition-opacity ${active ? "opacity-100" : "opacity-0"}`}
                  />
                  <item.icon size={17} color={active ? "var(--brand-accent)" : "var(--chrome-foreground)"} className='shrink-0 opacity-90' />
                  <span className={`text-[0.95rem] group-data-[collapsible=icon]:hidden ${active ? "font-semibold text-chrome-foreground" : "font-medium text-chrome-foreground/70"}`}>
                    {item.title}
                  </span>
                </SidebarMenuButton>
              );
            })()}
            {item.items?.length && (
              <>
                <CollapsibleTrigger render={<SidebarMenuAction className='data-panel-open:rotate-90 size-8 z-50' />}>
                  <ChevronRight />
                  <span className='sr-only'>Toggle</span>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items?.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.title}>
                        <SidebarMenuSubButton
                          isActive={subItem.url === pathname}
                          render={<Link href={subItem.url} onClick={isMobile ? toggleSidebar : undefined} />}
                        >
                          <span>{subItem.title}</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </>
            )}
          </Collapsible>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

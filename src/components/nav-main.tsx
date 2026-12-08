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
    <SidebarGroup className='p-0 m-0 py-10'>
      <SidebarMenu className='space-y-1'>
        {items.map((item) => (
          <Collapsible
            key={item.title}
            open={isOpen}
            onOpenChange={setIsOpen}
            render={
              <SidebarMenuItem
                className={`${open ? "ml-4" : "ml-8"}`}
                style={{
                  background: item.url === pathname ? "var(--surface)" : "var(--chrome)",
                  padding: !open ? "12px 0 12px 12px" : "0px",
                  borderRadius: "16px 0 0 16px",
                }}
              />
            }
          >
            <SidebarMenuButton
              className='h-14'
              size='lg'
              tooltip={item.title}
              render={
                <Link
                  className={`flex items-center gap-3 relative py-2 focus-visible:ring-0!`}
                  style={{
                    justifyContent: open ? "flex-start" : "center",
                    background: item.url === pathname ? "var(--surface)" : "var(--chrome)",
                    zIndex: item.url === pathname ? 10 : "auto",
                    borderRadius: !open ? "100%" : "12px",
                  }}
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
              <div
                style={{ background: item.url === pathname ? "var(--brand)" : "transparent" }}
                className={`flex items-center justify-center rounded-full p-3 ${
                  item.url === pathname && "shadow-[0px_5px_10px_0px_rgba(0,0,0,0.2)"
                }]`}
              >
                <item.icon size={17} color={item.url === pathname ? "var(--brand-foreground)" : "var(--chrome-foreground)"} />
              </div>
              <span
                className={`text-base font-medium ${item.url === pathname ? "text-brand-deep font-semibold" : "text-chrome-foreground/80"}`}
                style={{ display: open ? "inline-block" : "none" }}
              >
                {item.title}
              </span>
            </SidebarMenuButton>
            {item.url === pathname && (
              <>
                <span className='absolute -top-6 right-0 h-6 w-6 bg-surface z-10'>
                  <span className='absolute top-0 right-0 h-6 w-6 bg-chrome rounded-br-full' />
                </span>
                <span className='absolute -bottom-6 right-0 h-6 w-6 bg-surface z-10'>
                  <span className='absolute bottom-0 right-0 h-6 w-6 bg-chrome rounded-tr-full' />
                </span>
              </>
            )}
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

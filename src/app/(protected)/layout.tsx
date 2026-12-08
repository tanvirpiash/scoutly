import { AppSidebar } from "@/components/app-sidebar";
import { HeaderBreadcrumb } from "@/components/layout/header-breadcrumb";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getPanelSession } from "@/server/session";
import { redirect } from "next/navigation";
import AppProviders from "./provider";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getPanelSession();
  if (!session) redirect("/login");
  return (
    <AppProviders>
      <div className="[--header-height:calc(--spacing(14))]">
        <SidebarProvider className="flex flex-col">
          <SiteHeader userData={session} />
          <div className="flex flex-1 overflow-auto">
            <AppSidebar />
            <div className="flex flex-col w-full">
              <HeaderBreadcrumb />
              <div className="p-4">
                <SidebarInset>
                  <div className="container mx-auto px-4">{children}</div>
                </SidebarInset>
              </div>
            </div>
          </div>
        </SidebarProvider>
      </div>
    </AppProviders>
  );
}

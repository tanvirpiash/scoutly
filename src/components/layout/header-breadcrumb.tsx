"use client";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function HeaderBreadcrumb() {
  const pathname = usePathname();
  return (
    <Breadcrumb className='container mx-auto px-8 mt-6'>
      <BreadcrumbList className='font-mono text-[11px] uppercase tracking-[0.12em]'>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href='/' />}>Home</BreadcrumbLink>
        </BreadcrumbItem>
        {pathname !== "/" && (
          <>
            {pathname
              .replace("/", "")
              .split("/")
              .map((path, index) => {
                return (
                  <span key={`${path}-${index}`}>
                    /{" "}
                    <BreadcrumbItem>
                      <BreadcrumbPage>
                        {path
                          .split("-")
                          .map(
                            (pathSplited) => " " + pathSplited.slice(0, 1).toUpperCase() + pathSplited.slice(1) + " ",
                          )}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </span>
                );
              })}
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

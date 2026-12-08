"use client";
import { useIsClient } from "@/hooks/use-is-client";

import { useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Suspense, useEffect, useMemo, useState, ViewTransition } from "react";

function RegularPaymentHeaderContent() {
  const { state } = useSidebar();
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const headerWidth = useMemo(() => {
    if (windowWidth >= 1024 && windowWidth <= 1280) {
      return state === "expanded" ? `calc(100% - ${-(windowWidth - 1280)}px)` : "auto";
    }
    return "auto";
  }, [windowWidth, state]);

  return (
    <header style={{ width: headerWidth }} className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-bold mb-4">List of Regular Payments</h1>
    </header>
  );
}

function RegularPaymentHeaderFallback() {
  return (
    <header className="mb-6 flex items-center justify-between">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-10 w-32" />
    </header>
  );
}

export default function RegularPaymentHeader() {
  const isMounted = useIsClient();

  return (
    <Suspense fallback={<RegularPaymentHeaderFallback />}>
      <Activity mode={isMounted ? "visible" : "hidden"}>
        <ViewTransition>
          <RegularPaymentHeaderContent />
        </ViewTransition>
      </Activity>
    </Suspense>
  );
}

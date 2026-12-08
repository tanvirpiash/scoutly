"use client";
import { useIsClient } from "@/hooks/use-is-client";

import { Activity, Suspense, useEffect, useMemo, useState, ViewTransition } from "react";
import { useSidebar } from "../ui/sidebar";
import { Skeleton } from "../ui/skeleton";
import CreateMediaForm from "./create";

function MediaHeaderContent() {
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
      <h1 className="text-2xl font-bold mb-4">List of Media</h1>
      <CreateMediaForm />
    </header>
  );
}

// Loading fallback component
function MediaHeaderFallback() {
  return (
    <header className="mb-6 flex items-center justify-between">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-10 w-32" />
    </header>
  );
}

export default function MediaHeader() {
  const isMounted = useIsClient();

  return (
    <Suspense fallback={<MediaHeaderFallback />}>
      <Activity mode={isMounted ? "visible" : "hidden"}>
        <ViewTransition>
          <MediaHeaderContent />
        </ViewTransition>
      </Activity>
    </Suspense>
  );
}

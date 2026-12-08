export const invalidateQueryAcrossTabs = (queryKey: string[]): boolean => {
  if (typeof BroadcastChannel === "undefined") {
    console.warn("BroadcastChannel is not supported in this browser");
    return false;
  }

  try {
    const channel = new BroadcastChannel("query-invalidation");
    channel.postMessage({
      type: "INVALIDATE_QUERY",
      queryKey,
    });
    channel.close();
    return true;
  } catch (error) {
    console.error("Failed to invalidate query across tabs:", error);
    return false;
  }
};

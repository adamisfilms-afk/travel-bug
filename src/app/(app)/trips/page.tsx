"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

/** Your trips now live on Home. Old links (/trips?trip=…) still open that trip's planner. */
function TripsRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  useEffect(() => {
    const id = params.get("trip");
    router.replace(id ? `/trips/${id}` : "/home");
  }, [params, router]);
  return null;
}

export default function TripsPage() {
  return (
    <Suspense>
      <TripsRedirect />
    </Suspense>
  );
}

import type { ReactNode } from "react";
import { Suspense } from "react";
import { getDisplayedGoogleReviews } from "@/lib/google-reviews";

async function GoogleReviewsInner({
  children,
}: {
  children: (
    payload: Awaited<ReturnType<typeof getDisplayedGoogleReviews>>,
  ) => ReactNode;
}) {
  const payload = await getDisplayedGoogleReviews();
  if (payload.reviews.length === 0) return null;
  return children(payload);
}

export function GoogleReviews({
  children,
}: {
  children: (
    payload: Awaited<ReturnType<typeof getDisplayedGoogleReviews>>,
  ) => ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <GoogleReviewsInner>{children}</GoogleReviewsInner>
    </Suspense>
  );
}

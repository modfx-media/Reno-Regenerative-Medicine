import { cache } from "react";
import { unstable_cache } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import {
  fiveStarReviews,
  googleReviewsMeta,
  isFiveStarReview,
  type GoogleReview,
  type GoogleReviewsMeta,
} from "./reviews";
import { serveFallbackWithoutCaching } from "./cms/keep-last-good";

const REVIEWS_REVALIDATE_SECONDS = 60 * 60 * 24;
const PLACES_TIMEOUT_MS = 5000;
const PLACES_FIELD_MASK = "id,rating,userRatingCount,googleMapsUri,reviews";

export type GoogleReviewsPayload = {
  reviews: GoogleReview[];
  meta: GoogleReviewsMeta;
};

type PlacesReview = {
  rating?: number;
  relativePublishTimeDescription?: string;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string };
};

type PlacesDetailsResponse = {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: PlacesReview[];
  error?: { message?: string; status?: string };
};

type LegacyPlaceReview = {
  rating?: number;
  text?: string;
  author_name?: string;
  relative_time_description?: string;
};

type LegacyPlaceDetailsResponse = {
  status?: string;
  error_message?: string;
  result?: {
    rating?: number;
    user_ratings_total?: number;
    url?: string;
    reviews?: LegacyPlaceReview[];
  };
};

function reviewKey(review: GoogleReview): string {
  return `${review.name.trim().toLowerCase()}|${review.quote.trim().toLowerCase()}`;
}

function mergeFiveStarReviews(
  ...lists: GoogleReview[][]
): GoogleReview[] {
  const seen = new Set<string>();
  const merged: GoogleReview[] = [];

  for (const list of lists) {
    for (const review of list) {
      if (!isFiveStarReview(review)) continue;
      const key = reviewKey(review);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(review);
    }
  }

  return merged;
}

function fallbackPayload(): GoogleReviewsPayload {
  return {
    reviews: fiveStarReviews,
    meta: { ...googleReviewsMeta, fiveStarCount: fiveStarReviews.length },
  };
}

function mapPlaceReview(review: PlacesReview): GoogleReview | null {
  const quote = (review.text?.text ?? review.originalText?.text ?? "").trim();
  const name = review.authorAttribution?.displayName?.trim() ?? "";
  const rating = review.rating ?? 0;

  // Exact 5 only. Drop 4, 4.5, empty text, and nameless authors here.
  if (rating !== 5 || !quote || !name) return null;

  return {
    quote,
    name,
    rating: 5,
    relativeTime: review.relativePublishTimeDescription,
  };
}

function mapLegacyReview(review: LegacyPlaceReview): GoogleReview | null {
  const quote = review.text?.trim() ?? "";
  const name = review.author_name?.trim() ?? "";
  const rating = review.rating ?? 0;

  if (rating !== 5 || !quote || !name) return null;

  return {
    quote,
    name,
    rating: 5,
    relativeTime: review.relative_time_description,
  };
}

function getApiKey(): string | undefined {
  return (
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim()
  );
}

function placesSignal(): AbortSignal {
  return AbortSignal.timeout(PLACES_TIMEOUT_MS);
}

function requireCount(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Google Places response did not include a ${label}`);
  }
  return value;
}

async function fetchPlacesNew(
  apiKey: string,
  placeId: string,
): Promise<GoogleReviewsPayload> {
  const response = await fetch(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
    {
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": PLACES_FIELD_MASK,
      },
      signal: placesSignal(),
      next: {
        revalidate: REVIEWS_REVALIDATE_SECONDS,
        tags: ["google-reviews"],
      },
    },
  );

  const data = (await response.json()) as PlacesDetailsResponse;

  if (!response.ok || data.error) {
    throw new Error(
      data.error?.message ?? response.statusText ?? "Google Places request failed",
    );
  }

  const liveReviews = (data.reviews ?? [])
    .map(mapPlaceReview)
    .filter((review): review is GoogleReview => review !== null)
    .filter(isFiveStarReview);

  const reviews = mergeFiveStarReviews(liveReviews, fiveStarReviews);

  return {
    reviews,
    meta: {
      rating: typeof data.rating === "number" ? data.rating : googleReviewsMeta.rating,
      reviewCount: requireCount(data.userRatingCount, "review count"),
      fiveStarCount: reviews.length,
      placeId,
      reviewsUrl: data.googleMapsUri ?? googleReviewsMeta.reviewsUrl,
    },
  };
}

async function fetchPlacesLegacy(
  apiKey: string,
  placeId: string,
): Promise<GoogleReviewsPayload> {
  const params = new URLSearchParams({
    place_id: placeId,
    fields: "name,rating,user_ratings_total,reviews,url",
    reviews_sort: "most_relevant",
    key: apiKey,
  });

  const response = await fetch(
    `https://maps.googleapis.com/maps/api/place/details/json?${params.toString()}`,
    {
      signal: placesSignal(),
      next: {
        revalidate: REVIEWS_REVALIDATE_SECONDS,
        tags: ["google-reviews"],
      },
    },
  );

  const data = (await response.json()) as LegacyPlaceDetailsResponse;

  if (!response.ok || data.status !== "OK" || !data.result) {
    throw new Error(
      data.error_message ?? data.status ?? response.statusText ?? "Google Places legacy request failed",
    );
  }

  const liveReviews = (data.result.reviews ?? [])
    .map(mapLegacyReview)
    .filter((review): review is GoogleReview => review !== null)
    .filter(isFiveStarReview);

  const reviews = mergeFiveStarReviews(liveReviews, fiveStarReviews);

  return {
    reviews,
    meta: {
      rating: typeof data.result.rating === "number" ? data.result.rating : googleReviewsMeta.rating,
      reviewCount: requireCount(data.result.user_ratings_total, "review count"),
      fiveStarCount: reviews.length,
      placeId,
      reviewsUrl: data.result.url ?? googleReviewsMeta.reviewsUrl,
    },
  };
}

/**
 * Live Places payload only. Throws on any failure so fallback reviews or
 * counts are never written into the ISR cache.
 */
export async function fetchLiveGoogleReviews(): Promise<GoogleReviewsPayload> {
  const apiKey = getApiKey();
  const placeId =
    process.env.GOOGLE_PLACE_ID?.trim() || googleReviewsMeta.placeId;

  if (!apiKey || !placeId || placeId.startsWith("REPLACE_")) {
    throw new Error("Google Places credentials are not configured");
  }

  try {
    return await fetchPlacesNew(apiKey, placeId);
  } catch (newError) {
    try {
      return await fetchPlacesLegacy(apiKey, placeId);
    } catch {
      throw newError;
    }
  }
}

const cachedLiveGoogleReviews = unstable_cache(
  fetchLiveGoogleReviews,
  ["google-reviews-live"],
  {
    revalidate: REVIEWS_REVALIDATE_SECONDS,
    tags: ["google-reviews"],
  },
);

/**
 * Places API (New), then 5-star reviews with text only.
 * Google returns at most 5 most-relevant reviews. Filter that set,
 * then keep every verified 5-star quote already on file for this clinic.
 * A failed Places read is not cached: the page falls back for this request only.
 */
export const getDisplayedGoogleReviews = cache(
  async (): Promise<GoogleReviewsPayload> => {
    try {
      return await cachedLiveGoogleReviews();
    } catch (error) {
      unstable_rethrow(error);
      console.error("Google Places reviews fetch error:", error);
      return serveFallbackWithoutCaching(fallbackPayload());
    }
  },
);

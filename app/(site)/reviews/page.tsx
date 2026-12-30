import { withCmsSchema } from "@/lib/cms/schema-overlay";

export const revalidate = 3600;

import type { Metadata } from "next";
import Header from "../components/Header";
import Footer from "../components/Footer";
import PageHero from "../components/PageHero";
import CTASection from "../components/CTASection";
import ReviewsBody from "./ReviewsBody";
import { getDisplayedGoogleReviews } from "@/lib/google-reviews";
import { withCmsMetadata } from "@/lib/cms/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return withCmsMetadata('/reviews/', {
  title: "Patient Reviews and Stories",
  description:
    "Wondering if our treatments really work? Read honest reviews from our patients who have found natural relief from daily aches. Book your visit today!",
  alternates: { canonical: "https://www.renoregen.com/reviews/" },
  openGraph: {
    title: "Patient Reviews and Stories",
    description:
      "Wondering if our treatments really work? Read honest reviews from our patients who have found natural relief from daily aches. Book your visit today!",
    url: "https://www.renoregen.com/reviews/",
    type: "website",
  },
});
}

async function Page() {
  const { reviews, meta } = await getDisplayedGoogleReviews();

  return (
    <>
      <Header />
      <main>
        <PageHero
          eyebrow="Reno Regenerative Medicine"
          title="Reviews"
          image="/images/services/chiropractic-care.jpg"
          imageAlt="Patient reviews for Reno Regenerative Medicine"
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Reviews" },
          ]}
          size="md"
        />
        <ReviewsBody reviews={reviews} meta={meta} />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}

export default withCmsSchema("/reviews/", Page);

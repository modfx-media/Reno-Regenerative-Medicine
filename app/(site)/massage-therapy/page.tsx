import { withCmsSchema } from "@/lib/cms/schema-overlay";

export const revalidate = 3600;

import type { Metadata } from "next";
import Header from "../components/Header";
import Footer from "../components/Footer";
import PageHero from "../components/PageHero";
import CTASection from "../components/CTASection";
import MassageTherapyBody from "./MassageTherapyBody";
import { generateMetadata as buildMeta } from "../lib/seo";
import { SERVICES_BY_SLUG } from "../lib/services";
import JsonLd from "../components/JsonLd";
import {
  buildServiceSchema,
  buildServiceOfferingSchema,
  buildServiceBreadcrumbSchema,
} from "../lib/jsonLd";
import { withCmsMetadata } from "@/lib/cms/metadata";

const SLUG = "massage-therapy" as const;
const service = SERVICES_BY_SLUG[SLUG];

export async function generateMetadata(): Promise<Metadata> {
  return withCmsMetadata("/massage-therapy/", buildMeta({
    slug: `/${SLUG}/`,
    title: "Wellness Massage Therapy in Reno, NV",
    description:
      "Book a 30- or 60-minute wellness massage at Reno Regenerative Medicine in Reno, NV. Call the office to schedule — massage is not booked online.",
    image: service.image,
  }));
}

function Page() {
  return (
    <>
      <JsonLd
        schema={[
          buildServiceSchema(SLUG),
          buildServiceOfferingSchema(SLUG),
          buildServiceBreadcrumbSchema(SLUG),
        ]}
      />
      <Header />
      <main>
        <PageHero
          eyebrow="Service"
          title="Wellness Massage in Reno, NV"
          image={service.image}
          imageAlt="Wellness massage at Reno Regenerative Medicine"
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Services", href: "/services/" },
            { label: service.name },
          ]}
          size="md"
          overlay="light"
        />
        <MassageTherapyBody />
        <CTASection
          title="Call to Book a Wellness Massage"
          subtitle="Choose a 30- or 60-minute session. Massage is scheduled by phone."
          showPrimary={false}
        />
      </main>
      <Footer />
    </>
  );
}

export default withCmsSchema("/massage-therapy/", Page);

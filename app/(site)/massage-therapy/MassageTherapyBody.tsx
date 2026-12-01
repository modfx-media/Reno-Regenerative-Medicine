"use client";

import ServiceShell from "../components/ServiceShell";
import {
  ExactContent,
  RelatedServices,
} from "../components/ServiceBlocks";

const PARAGRAPHS: React.ReactNode[] = [
  "Wellness massage is hands-on care for muscle tension, stiffness, and the kind of tiredness that builds up from work, training, or a long week. Sessions are calm and focused on how you feel, not on a medical procedure.",
  "You can book either length: 30 minutes or 60 minutes.",
];

export default function MassageTherapyBody() {
  return (
    <ServiceShell sidebarIntent="call">
      <div className="space-y-10">
        <ExactContent
          eyebrow="Massage Therapy"
          heading="Wellness massage, booked by phone"
          paragraphs={PARAGRAPHS}
          showCta={false}
        />
        <section className="rounded-3xl bg-gradient-to-br from-[#0a120d] via-[#13231a] to-[#1f3a28] p-8 text-white sm:p-10">
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.22em] text-[#f3d99a]">
            <span aria-hidden className="h-px w-6 bg-[#f3d99a]/70" />
            Self Care
          </span>
          <h2 className="mt-4 font-serif-display text-3xl leading-[1.15] tracking-tight sm:text-[34px]">
            A quiet hour that belongs to you
          </h2>
          <p className="mt-4 max-w-2xl text-[16.5px] leading-[1.75] text-white/80">
            Wellness massage is time set aside for yourself. Whether you book 30 minutes or a full hour, it is a chance to slow down, ease everyday tension, and leave feeling more rested.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { title: "Slow down", body: "Step away from the week and spend the session on how you feel." },
              { title: "Ease tension", body: "Hands-on care for the tightness that builds up from work, training, and long days." },
              { title: "Feel restored", body: "Leave with a little more ease in your body and a clearer head." },
            ].map((item) => (
              <li key={item.title} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                <h3 className="font-serif-display text-xl leading-snug">{item.title}</h3>
                <p className="mt-2 text-[14.5px] leading-[1.65] text-white/70">{item.body}</p>
              </li>
            ))}
          </ul>
          <a
            href="tel:+17756839026"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#c6b180] px-7 py-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-[#0a120d] transition-colors hover:bg-[#f3d99a]"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.86 19.86 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Call (775) 683-9026
          </a>
        </section>
        <RelatedServices
          slugs={["chiropractic-care", "physical-therapy", "trigger-point-injections"]}
        />
      </div>
    </ServiceShell>
  );
}

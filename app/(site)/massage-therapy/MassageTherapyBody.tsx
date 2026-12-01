"use client";

import ServiceShell from "../components/ServiceShell";
import {
  ExactContent,
  ProcessSteps,
  IconBulletList,
  RelatedServices,
} from "../components/ServiceBlocks";

const PARAGRAPHS: React.ReactNode[] = [
  "Wellness massage is hands-on care for muscle tension, stiffness, and the kind of tiredness that builds up from work, training, or a long week. Sessions are calm and focused on how you feel, not on a medical procedure.",
  "You can book either length: 30 minutes or 60 minutes. A 30-minute visit is the shorter option. A 60-minute visit is a full wellness massage with more time.",
  <>
    There is no online scheduling link for massage. Call the office at{" "}
    <a
      href="tel:+17756839026"
      className="font-medium text-[#4a7c59] underline underline-offset-4 hover:text-[#2e5e3f]"
    >
      (775) 683-9026
    </a>{" "}
    and tell us whether you want 30 minutes or 60 minutes. We will book your session over the phone.
  </>,
];

const STEPS = [
  {
    n: "01",
    title: "Call the office",
    body: "Massage is booked by phone only. Call (775) 683-9026 during office hours.",
  },
  {
    n: "02",
    title: "Choose 30 or 60 minutes",
    body: "Tell us which session you want, and we will find a time on the schedule.",
  },
  {
    n: "03",
    title: "Come in for your massage",
    body: "Arrive for your wellness massage and let us know where you feel tight or tired.",
  },
];

const SESSIONS = [
  {
    title: "30 minutes",
    body: "A shorter wellness massage when you want a focused visit.",
  },
  {
    title: "60 minutes",
    body: "A full hour with more time for a whole-body wellness massage.",
  },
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
        <IconBulletList
          eyebrow="Session Length"
          heading="30 or 60 minutes"
          intro="Both lengths are wellness massage. Choose one when you call."
          items={SESSIONS}
          footer={
            <a
              href="tel:+17756839026"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4a7c59] to-[#3d7a52] px-7 py-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-white shadow-[0_18px_36px_-18px_rgba(74,124,89,0.85)] transition-colors hover:from-[#3d7a52] hover:to-[#2e5e3f]"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.86 19.86 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92Z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Call (775) 683-9026
            </a>
          }
        />
        <ProcessSteps heading="How to Book a Massage" steps={STEPS} />
        <RelatedServices
          slugs={["chiropractic-care", "physical-therapy", "trigger-point-injections"]}
        />
      </div>
    </ServiceShell>
  );
}

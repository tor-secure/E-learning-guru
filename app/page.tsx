import Image from "next/image";
import Link from "next/link";

import { Reveal } from "@/src/components/reveal";
import { SiteHeader } from "@/src/components/site-header";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-[radial-gradient(ellipse_at_78%_18%,#d8f6f2_0%,transparent_42%),linear-gradient(180deg,#f7fffe_0%,#eef8f8_100%)] text-[#10253f]">
      <SiteHeader />

      <main className="mx-auto grid w-full max-w-[1180px] items-start gap-8 px-6 pt-2 pb-8 lg:grid-cols-[1fr_1.05fr]">
        <div className="fade-in">
          <p className="text-sm font-bold tracking-[0.18em] text-[#14b8a6]">LEARN WITH CONFIDENCE</p>
          <h1 className="mt-4 text-[44px] font-extrabold leading-[1.05] tracking-tight sm:text-[56px]">
            Build your knowledge.
            <span className="mt-1 block text-[#0e9b8d]">Protect what matters.</span>
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-8 text-[#5c6f80]">
            Practical, easy-to-follow learning in data privacy, DPDP compliance, and responsible digital practices.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="#courses" className="inline-flex items-center gap-2 rounded-full bg-[#14c4b0] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(20,196,176,0.28)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e9b8d] hover:shadow-[0_14px_24px_rgba(14,155,141,0.35)]">
              Explore courses <span aria-hidden>→</span>
            </Link>
            <Link href="#about" className="inline-flex items-center gap-2 rounded-full border border-[#d5e2ea] bg-white px-6 py-3.5 text-sm font-semibold text-[#16324a] transition duration-200 hover:-translate-y-0.5 hover:border-[#14c4b0] hover:text-[#0e9b8d]">
              How it works
              <span className="grid h-5 w-5 place-items-center rounded-full border border-[#16324a] text-[9px]" aria-hidden>
                ▶
              </span>
            </Link>
          </div>
          <p className="mt-8 flex items-center gap-2 text-sm text-[#3e5870]">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#e5f8f5] text-[#12b5a5]" aria-hidden>
              ✓
            </span>
            Learn at your pace · Earn a certificate
          </p>
        </div>
        <HeroVisual />
      </main>

      <section id="courses" className="mx-auto w-full max-w-[1180px] scroll-mt-24 px-6 py-16">
        <Reveal>
        <p className="text-sm font-bold tracking-[0.18em] text-[#14b8a6]">COURSES</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight">We offer three courses right now</h2>
        <p className="mt-3 max-w-xl text-[#5c6f80]">The Digital Personal Data Protection Act 2023, DPDP for data protection officers, and the Data Principal Rules 2025.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {courses.map((course, index) => (
            <Reveal key={course.title} delay={index * 0.12} className="h-full">
            <article className="flex h-full flex-col overflow-hidden border border-[#e4eef3] bg-white shadow-[0_12px_28px_rgba(16,50,70,0.06)]">
              {"image" in course && course.image ? (
                <Image src={course.image} alt={course.title} width={1024} height={576} className="h-auto w-full object-contain" />
              ) : null}
              <div className="flex flex-1 flex-col p-6">
              <p className="text-xs font-bold tracking-wide text-[#0e9b8d]">{course.level}</p>
              <h3 className="mt-2 text-xl font-extrabold leading-snug">{course.title}</h3>
              <p className="mt-3 flex-1 text-justify text-sm leading-6 text-[#5c6f80]">{course.summary}</p>
              <p className="mt-4 text-xs font-semibold text-[#3e5870]">{course.length}</p>
              <Link href={course.cover ? `/courses/${course.slug}?cover=${course.cover}` : `/courses/${course.slug}`} className="mt-5 inline-flex w-fit items-center rounded-full bg-[#e7f8f6] px-4 py-2 text-sm font-semibold text-[#0e9b8d] transition hover:bg-[#14c4b0] hover:text-white">
                View course
              </Link>
              </div>
            </article>
            </Reveal>
          ))}
        </div>
        </Reveal>
      </section>

      <section id="about" className="scroll-mt-24 bg-white/70">
        <Reveal className="mx-auto grid w-full max-w-[1180px] gap-10 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-sm font-bold tracking-[0.18em] text-[#14b8a6]">HOW IT WORKS</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Learn, practice, then prove it</h2>
            <p className="mt-3 text-[#5c6f80]">Each course is built for people who handle personal data, not for a classroom that never ends.</p>
          </div>
          <ol className="grid gap-4">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-[#e4eef3] bg-white px-5 py-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#14c4b0] text-sm font-extrabold text-white">{index + 1}</span>
                <div>
                  <h3 className="font-extrabold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#5c6f80]">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      <section id="resources" className="mx-auto w-full max-w-[1180px] scroll-mt-24 px-6 py-16">
        <Reveal>
        <p className="text-sm font-bold tracking-[0.18em] text-[#14b8a6]">WHY E-LEARNING GURU</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Built around privacy, not generic lessons</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map((reason, index) => (
            <Reveal key={reason.title} delay={index * 0.1} className="h-full">
            <article className="h-full rounded-3xl bg-white p-5 shadow-[0_12px_28px_rgba(16,50,70,0.06)]">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#e7f8f6] text-lg text-[#0e9b8d]" aria-hidden>{reason.mark}</span>
              <h3 className="mt-4 font-extrabold">{reason.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5c6f80]">{reason.body}</p>
            </article>
            </Reveal>
          ))}
        </div>
        </Reveal>
      </section>

      <section className="mx-auto w-full max-w-[1180px] px-6 pb-16">
        <Reveal className="flex flex-col items-start justify-between gap-6 rounded-[32px] bg-[linear-gradient(135deg,#073049_0%,#0e7c74_100%)] px-8 py-10 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">Ready to protect what matters?</h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-[#d5ebe8]">Create an account, verify your email, and start the first lesson today.</p>
          </div>
          <Link href="/sign-up" className="rounded-full bg-[#14c4b0] px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#0e9b8d]">
            Create your account
          </Link>
        </Reveal>
      </section>

      <footer className="border-t border-[#e4eef3] px-6 py-6 text-sm text-[#5c6f80]">
        <Reveal className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-3">
          <p>E-Learning Guru · Powered by Consent Guru</p>
          <div className="flex gap-4 font-semibold">
            <Link href="#courses" className="hover:text-[#0e9b8d]">Courses</Link>
            <Link href="/sign-in" className="hover:text-[#0e9b8d]">Sign in</Link>
          </div>
        </Reveal>
      </footer>
    </div>
  );
}

const courses = [
  {
    title: "Digital Personal Data Protection Act 2023",
    slug: "dpdp-act-2023",
    cover: "act",
    image: "/courses/dpdp-act.jpg",
    level: "Law",
    length: "The Digital Personal Data Protection Act",
    summary: "What the Act requires: consent, purpose, duties of those who handle personal data, and the rights of individuals.",
  },
  {
    title: "Digital Personal Data Protection for Data Protection Officers",
    slug: "certified-dpo",
    cover: "dpo",
    image: "/courses/dpdp-for-dpo.jpg",
    level: "For officers",
    length: "The role of a data protection officer",
    summary: "How a DPO applies the DPDP Act: notices, consent, safeguards, and answering people about their data.",
  },
  {
    title: "Data Principal Rules 2025",
    slug: "dpdp-act-2023",
    cover: "rules",
    image: "/courses/dpdp-rules-2025.jpg",
    level: "Rules",
    length: "DPDP Rules 2025",
    summary: "How the 2025 rules apply to a data principal: notices, consent, rights requests, and the duties of the organisation that holds the data.",
  },
];

const steps = [
  { title: "Create your account", body: "Sign up with email or Google, then confirm the code we send you." },
  { title: "Work through short lessons", body: "Each lesson is focused. Pause whenever you need to and come back later." },
  { title: "Earn a certificate", body: "Finish the path and keep a record of what you completed." },
];

const reasons = [
  { mark: "01", title: "Your own pace", body: "Lessons stay available. Progress is saved to your account." },
  { mark: "02", title: "Plain language", body: "Rules are explained with examples, not legal walls of text." },
  { mark: "03", title: "Privacy first", body: "The subject is data protection, and the product is built around that." },
  { mark: "04", title: "A finish line", body: "Complete the course and download a certificate you can share." },
];

function HeroVisual() {
  return (
    <div className="fade-in relative mx-auto w-full max-w-[560px]" style={{ animationDelay: "0.15s" }}>
      <Image
        src="/hero.png"
        alt="Learner with an open book, a course on a laptop, and a privacy shield"
        width={1024}
        height={682}
        priority
        className="h-auto w-full"
      />
    </div>
  );
}

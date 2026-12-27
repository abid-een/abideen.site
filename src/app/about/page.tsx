import type { Metadata } from "next";
import { MotionSection } from "@/components/MotionSection";
import { SectionHeading } from "@/components/SectionHeading";

export const metadata: Metadata = {
  title: "About | abideen.site",
  description:
    "Professional background, engineering strengths, and working style for hiring teams.",
};

export default function AboutPage() {
  return (
    <>
      <MotionSection delay={0.05} className="space-y-6">
        <SectionHeading
          eyebrow="About"
          title="Data engineer working with Python and SQL."
          description="I work on data migration, data pipelines and master data, alongside software development."
        />
      </MotionSection>

      <MotionSection delay={0.12} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="surface-panel md:col-span-2 space-y-4">
          <h3 className="text-2xl font-semibold tracking-tight">
            Professional Summary
          </h3>
          <p className="text-white/72 leading-relaxed">
            Data Engineer with over 4 years of experience in data migration, Python
            data pipelines, master data management and SQL query optimization, in a
            role that also includes software development.
          </p>
        </article>
        <article className="surface-panel space-y-3">
          <p className="mono text-[11px] uppercase tracking-[0.16em] text-white/55">
            Technical Stack
          </p>
          <ul className="space-y-2 text-white/70">
            <li>Python, SQL, MySQL</li>
            <li>TypeScript, React, Node.js</li>
            <li>Docker, Redis, Nginx</li>
          </ul>
        </article>
      </MotionSection>

      <MotionSection delay={0.18} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article className="surface-panel space-y-4">
          <h3 className="text-xl font-semibold tracking-tight">Experience</h3>
          <div className="space-y-4">
            <div>
              <p className="font-medium">Data Engineer</p>
              <p className="text-sm text-white/55">Audenberg Technologies LLP • May 2022-Present</p>
            </div>
          </div>
        </article>
        <article className="surface-panel space-y-4">
          <h3 className="text-xl font-semibold tracking-tight">Education</h3>
          <div className="space-y-4">
            <div>
              <p className="font-medium">Master of Computer Applications (MCA)</p>
              <p className="text-sm text-white/55">Graduated 2024</p>
            </div>
            <div>
              <p className="font-medium">Bachelor of Commerce (B.Com)</p>
              <p className="text-sm text-white/55">Graduated 2022</p>
            </div>
            <div>
              <p className="font-medium">Postgraduate Executive Certificate in Data Science and AI</p>
              <p className="text-sm text-white/55">IIT Roorkee</p>
            </div>
          </div>
        </article>
      </MotionSection>
    </>
  );
}


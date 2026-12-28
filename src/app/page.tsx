import type { CSSProperties } from "react";
import { Cover } from "@/components/Cover";
import { Figure } from "@/components/Figure";
import { Portrait } from "@/components/Portrait";
import { ScrollEffects } from "@/components/ScrollEffects";
import { Stage } from "@/components/Stage";
import { Words } from "@/components/Words";
import { GROUPS } from "@/lib/coins";
import { earlier, email, github, history, industries, lakehouse, linkedin, skills, work } from "@/lib/content";

export default function Home() {
  return (
    <>
      <a className="skip" href="#work">Skip to my work</a>
      <Stage />
      <header className="nav">
        <a href="#top"><b>Abideen</b></a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#projects">Projects</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main id="top">
        <section className="journey" id="work" data-journey>
          <div className="pin">
            <div className="intro" data-intro>
              <div>
                <h1><Words>Syed Zain Ul Abideen Bukhari</Words></h1>
                <p className="role">Data engineer</p>
              </div>
              <div>
                <p>
                  I build Python pipelines, move data between systems and speed up SQL queries. My work so far covers
                  healthcare, logistics, manufacturing and fintech.
                </p>
                <div className="actions">
                  <a className="button" href="#projects">See my projects</a>
                  <a href={github}>GitHub</a>
                  <a href={linkedin}>LinkedIn</a>
                </div>
              </div>
            </div>
            <p className="where" data-where>Industries I’ve worked in</p>
            {industries.map((industry) => (
              <div className="caption" key={industry.name} data-caption>
                <h2>{industry.name}</h2>
                {industry.job && <h3>{industry.job}</h3>}
                <p>{industry.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="work">
          <h2 data-reveal><Words>What I do</Words></h2>
          <ul>
            {work.map((item) => (
              <li key={item.title} data-reveal>
                <h3>{item.title}</h3>
                <div>
                  <p>{item.text}</p>
                  <p className="tools">{item.tools}</p>
                </div>
                <Figure kind={item.kind} />
              </li>
            ))}
          </ul>
        </section>

        <section className="project" id="projects" data-steps={lakehouse.length} data-active="0">
          <div className="pin">
            <div className="title">
              <h2>Payments lakehouse</h2>
              <p>
                A pipeline that finds late, failed and unusual bank payments. I start building it in January 2027 with
                PySpark, Delta Lake, Airflow and Azure Databricks, and the code will be public.
              </p>
            </div>
            <ol className="index" aria-hidden="true">
              {lakehouse.map((step, i) => (
                <li key={step.name} data-step={i} className={i ? undefined : "on"}>{step.name}</li>
              ))}
            </ol>
            <div className="steps">
              {lakehouse.map((step, i) => (
                <div key={step.name} data-step={i} className={i ? undefined : "on"}>
                  <h3>{step.name}</h3>
                  <p>{step.text}</p>
                </div>
              ))}
            </div>
            <div className="groups" aria-hidden="true">
              {GROUPS.map((group) => (
                <p key={group.name} data-group>{group.name} <b>{group.count}</b></p>
              ))}
            </div>
            <p className="sample">Each coin is one made-up payment</p>
          </div>
        </section>

        <section className="earlier" aria-labelledby="earlier">
          <h2 id="earlier" data-reveal><Words>Finished projects</Words></h2>
          <ul>
            {earlier.map((item) => (
              <li key={item.title} data-reveal>
                <a href={item.href}>
                  <Cover kind={item.cover} />
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <span>View the code</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="about" id="about">
          <Portrait />
          <div>
            <h2 data-reveal><Words>I studied commerce first, then computers</Words></h2>
            <p className="lead" data-reveal>
              That helps when the data is money, because I understand what the numbers mean to the business as well as how
              they got there. I live in Kalaburagi, India.
            </p>
            <h3>Experience and education</h3>
            <dl>
              {history.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
            </dl>
            <h3>Skills</h3>
            <dl>
              {skills.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="contact" id="contact" data-finale>
        <div>
          <h2 data-reveal><Words>Get in touch</Words></h2>
          <a className="button mail" href={`mailto:${email}`}>{email}</a>
        </div>
        <div className="links">
          <a href={linkedin}>LinkedIn</a>
          <a href={github}>GitHub</a>
          <a href="#top" style={{ marginLeft: "auto" } as CSSProperties}>Back to top</a>
        </div>
      </footer>
      <ScrollEffects />
    </>
  );
}

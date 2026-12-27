import type { CSSProperties } from "react";
import { Cover } from "@/components/Cover";
import { Figure } from "@/components/Figure";
import { Portrait } from "@/components/Portrait";
import { ScrollEffects } from "@/components/ScrollEffects";
import { Stage } from "@/components/Stage";
import { Words } from "@/components/Words";
import { GROUPS } from "@/lib/coins";
import { earlier, education, email, github, industries, lakehouse, linkedin, work } from "@/lib/content";

export default function Home() {
  return (
    <>
      <a className="skip" href="#work">Skip to work</a>
      <Stage />
      <header className="nav">
        <a href="#top"><b>Abideen</b></a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#project">Project</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main id="top">
        <section className="journey" data-journey>
          <div className="pin">
            <div className="intro" data-intro>
              <h1><Words>Data engineering for hospitals, fleets, factories and finance</Words></h1>
              <p>
                I’m Syed Zain Ul Abideen Bukhari. I use Python and SQL to move, clean and connect the records these
                industries run on.
              </p>
            </div>
            {industries.map((industry) => (
              <div className="caption" key={industry.name} data-caption>
                <h2>{industry.name}</h2>
                <p>{industry.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="belief">
          <p data-scrub>
            <Words>
              A report is only as good as the data under it. I move records out of old systems, clean them up and keep the queries fast, so people can trust the answer.
            </Words>
          </p>
        </section>

        <section className="work" id="work">
          <h2 data-reveal><Words>What I do at work</Words></h2>
          <ul>
            {work.map((item) => (
              <li key={item.title} data-reveal>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <Figure kind={item.kind} />
              </li>
            ))}
          </ul>
        </section>

        <section className="project" id="project" data-steps={lakehouse.length} data-active="0">
          <div className="pin">
            <div className="title">
              <h2>Payments monitoring lakehouse</h2>
              <p>
                My next project, starting January 2027 with PySpark, Delta Lake, Airflow and Azure Databricks. The
                code will be public once it runs.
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
          <h2 id="earlier" data-reveal><Words>Earlier Python projects</Words></h2>
          <ul>
            {earlier.map((item) => (
              <li key={item.title} data-reveal>
                <a href={item.href}>
                  <Cover kind={item.cover} />
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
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
              So I care about what a number means to the business as much as how it got there. I work at Audenberg
              Technologies in Kalaburagi, India, on a mix of data engineering and software development.
            </p>
            <dl data-reveal>
              {education.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
              <div>
                <dt>Tools I use</dt>
                <dd>Python, SQL, MySQL, Git, Docker</dd>
              </div>
              <div>
                <dt>Learning now</dt>
                <dd>PySpark, Delta Lake, Databricks, Airflow, Kafka</dd>
              </div>
            </dl>
          </div>
        </section>
      </main>

      <footer className="contact" id="contact" data-finale>
        <div>
          <h2 data-reveal><Words>Get in touch</Words></h2>
          <a className="mail" href={`mailto:${email}`}>{email}</a>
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

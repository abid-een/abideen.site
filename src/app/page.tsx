import type { CSSProperties } from "react";
import { DataField } from "@/components/DataField";
import { Figure } from "@/components/Figure";
import { Portrait } from "@/components/Portrait";
import { Reveal } from "@/components/Reveal";
import { Words } from "@/components/Words";
import { earlier, education, email, github, lakehouse, linkedin, stages, work } from "@/lib/content";

const name = ["Syed Zain", "Ul Abideen", "Bukhari"];

export default function Home() {
  return (
    <>
      <a className="skip" href="#work">Skip to work</a>
      <header className="nav">
        <a href="#top">Abideen</a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#project">Project</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main id="top">
        <div className="story">
          <DataField />
          <section className="hero" data-step>
            <h1 aria-label={name.join(" ")}>
              {name.map((line, i) => (
                <span className="line" key={line} aria-hidden="true">
                  <span style={{ "--i": i } as CSSProperties}>{line}</span>
                </span>
              ))}
            </h1>
            <div className="intro">
              <p>I’m a data engineer working with Python and SQL, looking for my next role in Riyadh or Jeddah.</p>
              <a className="button" href="#contact">Get in touch</a>
            </div>
          </section>
          {stages.map((stage) => (
            <section className="stage" data-step key={stage.title}>
              <div>
                <h2>{stage.title}</h2>
                <p>{stage.text}</p>
              </div>
            </section>
          ))}
        </div>

        <section className="work" id="work">
          <h2 data-reveal><Words>What I do with data at work</Words></h2>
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

        <section className="project" id="project">
          <p className="status">Building this from January 2027</p>
          <h2 data-reveal><Words>Payments monitoring lakehouse</Words></h2>
          <p className="lead" data-reveal>
            A personal project that follows bank payments from the moment they arrive to the report that flags a
            problem. It uses synthetic data, and the code will be public once it runs.
          </p>
          <ol className="flow" data-reveal>
            {lakehouse.map((step, i) => (
              <li key={step.name} style={{ "--i": i } as CSSProperties}>
                <h3>{step.name}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <p className="stack">Planned with PySpark, Delta Lake, Airflow and Azure Databricks</p>
        </section>

        <section className="earlier" aria-labelledby="earlier">
          <h2 id="earlier" data-reveal><Words>Earlier Python projects</Words></h2>
          <ul>
            {earlier.map((item) => (
              <li key={item.title} data-reveal>
                <a href={item.href}>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <span>View code</span>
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

      <footer className="contact" id="contact">
        <h2 data-reveal><Words>Hiring in Riyadh or Jeddah?</Words></h2>
        <p className="lead">I can join from March 2027, and would need employer sponsorship.</p>
        <a className="mail" href={`mailto:${email}`}>{email}</a>
        <div className="links">
          <a href={linkedin}>LinkedIn</a>
          <a href={github}>GitHub</a>
          <a href="#top">Back to top</a>
        </div>
      </footer>
      <Reveal />
    </>
  );
}

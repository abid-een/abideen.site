import type { CSSProperties } from "react";
import { Figure } from "@/components/Figure";
import { Header } from "@/components/Header";
import { Portrait } from "@/components/Portrait";
import { ScrollEffects } from "@/components/ScrollEffects";
import { Stage } from "@/components/Stage";
import { Words } from "@/components/Words";
import { email, github, history, industries, linkedin, projects, services, stack } from "@/lib/content";
import { colors } from "@/lib/icons";

const tone = (name: string) => ({ "--tone": colors[name] }) as CSSProperties;

export default function Home() {
  return (
    <>
      <a className="skip" href="#projects">Skip to my projects</a>
      <Stage />
      <Header />

      <main id="top">
        <section className="journey" data-journey>
          <div className="pin">
            <div className="intro" data-intro>
              <h1><Words>Syed Zain Ul Abideen Bukhari</Words></h1>
              <p className="role">Data engineer and freelance developer</p>
              <p>
                I move financial records between systems, keep patient and customer records correct, and make slow
                MySQL queries faster.
                <span className="wide"> For freelance clients I build Flutter apps on Django, and business systems on ERPNext.</span>
              </p>
              <div className="actions">
                <a className="button" href="#projects">See my projects</a>
                <a href={github}>GitHub</a>
                <a href={linkedin}>LinkedIn</a>
              </div>
            </div>
            <p className="where" data-where>Industries I’ve worked in</p>
            {industries.map((industry) => (
              <div className="caption" key={industry.name} data-caption>
                <h2>{industry.name}</h2>
                {industry.job && <h3>{industry.job}</h3>}
                <p>{industry.text}</p>
                {industry.project && <a href={`/projects/${industry.project}/`}>See how it works</a>}
              </div>
            ))}
          </div>
        </section>

        <section className="projects" id="projects">
          <h2 data-reveal><Words>Projects</Words></h2>
          <ul>
            {projects.map((project) => (
              <li key={project.slug}>
                <a href={`/projects/${project.slug}/`}>
                  <div>
                    <p className="status">{project.status}</p>
                    <h3>{project.title}</h3>
                    <p>{project.line}</p>
                    <span>Read the story</span>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a static export has no image server */}
                  <img src={`/covers/${project.story}.webp`} alt="" width="1080" height="810" loading="lazy" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="stack" id="stack" data-stack>
          <div className="pin">
            <h2><Words>My stack</Words></h2>
            <dl>
              {stack.map((group) => (
                <div key={group.name} data-kind>
                  <dt>{group.name}</dt>
                  <dd className="names">{group.items.map((name) => <span key={name} style={tone(name)}>{name}</span>)}</dd>
                  <dd>{group.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="work" id="freelance">
          <h2 data-reveal><Words>Freelance work</Words></h2>
          <p className="lead" data-reveal>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load runs the page transition */}
            Right now I’m building a <a href="/projects/one-clinic-platform/">platform for clinics, pharmacies and
            diagnostic labs</a>, with a portal for their patients. This is what I can build for you.
          </p>
          <ul>
            {services.map((item) => (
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
          <a className="button" href="#contact">Tell me about your project</a>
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
          <a href="#top">Back to top</a>
        </div>
      </footer>
      <ScrollEffects />
    </>
  );
}

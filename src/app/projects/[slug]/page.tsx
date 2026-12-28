import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ScrollEffects } from "@/components/ScrollEffects";
import { Stage } from "@/components/Stage";
import { Words } from "@/components/Words";
import { email, projects } from "@/lib/content";
import { stories } from "@/lib/stories";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { title, line } = projects.find((project) => project.slug === slug)!;
  return {
    title: `${title}, Abideen Bukhari`,
    description: line,
    openGraph: { title, description: line, url: `/projects/${slug}/`, images: ["/og.png"], type: "article" },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const at = projects.findIndex((project) => project.slug === slug);
  const project = projects[at];
  const next = projects[(at + 1) % projects.length];
  const labels = stories[project.story].views.flatMap((view) => view.labels ?? []);
  return (
    <>
      <a className="skip" href="#story">Skip to the story</a>
      <Stage story={project.story} />
      <Header home="/" />

      <main id="top">
        <section className="opening">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load runs the page transition */}
          <a href="/#projects">All projects</a>
          <h1><Words>{project.title}</Words></h1>
          <p className="line">{project.line}</p>
          <dl>
            <div><dt>Status</dt><dd>{project.status}</dd></div>
            {project.facts.map((fact) => (
              <div key={fact.title}><dt>{fact.title}</dt><dd>{fact.text}</dd></div>
            ))}
          </dl>
        </section>

        <section className="project" aria-label="How it works" data-steps={project.steps.length}>
          <div className="pin">
            <ol className="index" aria-hidden="true">
              {project.steps.map((step, i) => (
                <li key={step.name} data-step={i} className={i ? undefined : "on"}>{step.name}</li>
              ))}
            </ol>
            <div className="steps">
              {project.steps.map((step, i) => (
                <div key={step.name} data-step={i} className={i ? undefined : "on"}>
                  <h2>{step.name}</h2>
                  <p>{step.text}</p>
                </div>
              ))}
            </div>
            <div className="labels" aria-hidden="true">
              {labels.map((label) => (
                <p key={label.text} data-label>{label.text} <b>{label.count}</b></p>
              ))}
            </div>
            <p className="sample">{project.sample}</p>
          </div>
        </section>

        <article className="chapters" id="story">
          {project.chapters.map((chapter) => (
            <section key={chapter.title}>
              <h2 data-reveal><Words>{chapter.title}</Words></h2>
              <div>
                {chapter.text.map((text) => <p key={text} data-reveal>{text}</p>)}
                {chapter.code && (
                  <figure data-reveal>
                    <figcaption>{chapter.code.caption}</figcaption>
                    <pre tabIndex={0}><code>{chapter.code.text}</code></pre>
                    {chapter.code.href && <a href={chapter.code.href}>Read the whole script on GitHub</a>}
                  </figure>
                )}
                {chapter.table && (
                  <table data-reveal>
                    <caption>{chapter.table.caption}</caption>
                    <thead>
                      <tr>{chapter.table.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr>
                    </thead>
                    <tbody>
                      {chapter.table.rows.map(([name, ...cells]) => (
                        <tr key={name}>
                          <th scope="row">{name}</th>
                          {cells.map((cell, i) => <td key={i}>{cell || <i>missing</i>}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {chapter.list && (
                  <dl data-reveal>
                    {chapter.list.map((item) => (
                      <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>
                    ))}
                  </dl>
                )}
              </div>
            </section>
          ))}
        </article>
      </main>

      <footer className="next">
        <a href={`/projects/${next.slug}/`}>
          <span>Next project</span>
          <strong>{next.title}</strong>
        </a>
        <p>Have something similar in mind? <a href={`mailto:${email}`}>{email}</a></p>
      </footer>
      <ScrollEffects />
    </>
  );
}

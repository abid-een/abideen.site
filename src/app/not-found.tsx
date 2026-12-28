import { Header } from "@/components/Header";
/* eslint-disable @next/next/no-html-link-for-pages -- a full page load runs the page transition */

export default function NotFound() {
  return (
    <>
      <Header home="/" />
      <main className="opening">
        <h1>Page not found</h1>
        <p className="line">This address doesn’t lead anywhere. It may belong to the old version of this site.</p>
        <p className="actions"><a className="button" href="/#projects">See my projects</a></p>
      </main>
    </>
  );
}

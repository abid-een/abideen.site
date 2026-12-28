/** The bar at the top of every page. `home` is empty on the home page and "/" everywhere else. */
export function Header({ home = "" }: { home?: string }) {
  return (
    <header className="nav">
      <a href={home || "#top"}><b>Abideen</b></a>
      <nav aria-label="Main">
        <a href={`${home}#projects`}>Projects</a>
        <a href={`${home}#stack`} className="wide">Stack</a>
        <a href={`${home}#freelance`}>Freelance</a>
        <a href={`${home}#about`} className="wide">About</a>
        <a href={`${home}#contact`}>Contact</a>
      </nav>
    </header>
  );
}

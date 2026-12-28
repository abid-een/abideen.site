# abideen.site

[![Home page of abideen.site](public/og.png)](https://abideen.site)

My portfolio: [abideen.site](https://abideen.site)

A static Next.js site with three.js scenes. The hospital, truck and vault are drawn in code, and the coins, blocks and cards on the project pages move with a small spring simulation.

## Run it

```bash
npm install
npm run dev
```

## Where things are

- `src/lib/content.ts`: all the text on the site
- `src/lib/models.ts`: the 3D models
- `src/lib/stories.ts`: how the pieces move in each project story
- `src/lib/stackScene.ts`: the stack blocks
- `src/lib/studio.ts`: the room behind every scene
- `examples/`: the two small scripts shown on the project pages. They need only Python.

`public/hero.webp` and `public/hero-tall.webp` are pictures of the opening scene, shown while the 3D loads. Take new ones if that scene changes.

Every push to `main` builds the site and puts it live on GitHub Pages.

## Credits

The robot arm is the UR10e from [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie), under the BSD-3-Clause licence in `public/models/robot-license.txt`. Brand icons come from [Simple Icons](https://simpleicons.org).

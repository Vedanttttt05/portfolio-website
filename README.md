# Vedant Patil, Backend Developer

My portfolio: **[vedantpatil05.vercel.app](https://vedantpatil05.vercel.app/)**

[![Vedant Patil. Backend developer in Navi Mumbai, looking for an internship.](public/preview.png)](https://vedantpatil05.vercel.app/)

There is one red full stop on the whole page. It belongs to whatever you're reading, and in each project it leaves its place to act out what the project does. In `nodemailer-outbox`, for example, it's the seal on an email that survives a server crash.

## Built with

React, TypeScript, Tailwind CSS and Vite. [Motion](https://motion.dev) does the small transitions and [Lenis](https://lenis.dev) the smooth scrolling. The project animations are drawn on a plain `<canvas>`, without an animation library.

## Run it

```sh
npm install
npm run dev      # development server
npm run build    # type-check, then build into dist/
```

## Where things are

| Path | What's in it |
| --- | --- |
| `src/data.ts` | All the content: projects, experience, skills, education |
| `public/config.json` | The link to my resume, which can change without a rebuild |
| `src/scenes/` | One animation per project and one for the internship, each a pure function of time |
| `src/lib/dot.ts` | Where the full stop is, and how it gets there |
| `src/lib/magnet.ts` | How the page holds on to a project while you scroll |

## Good to know

- Animations follow your system's reduced motion setting, and can be paused in the footer.
- Ctrl+K (or ⌘K) opens a terminal.
- The typeface is [Anek](https://github.com/EkType/Anek) by Ek Type, under the [SIL Open Font License](src/assets/fonts/OFL.txt).

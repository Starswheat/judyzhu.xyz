# Cognition Lab demo

Cognition Lab is developed in the independent, private [Starswheat/cognition-lab](https://github.com/Starswheat/cognition-lab) repository. The portfolio contains only a compiled, public demonstration in `public/cognition-lab/`. Work links to `/cognition-lab/` and includes the repository link; repository access still requires permission.

The demo uses synthetic match fixtures. It has no Riot credentials, AI provider credentials, local match history, uploaded recordings, or backend. Keep the personal application's data and secrets in its private working environment. A private source repository does not make the JavaScript delivered by this public demo private.

## Refresh the demonstration

From a clean Cognition Lab checkout, build its dedicated demo target. The output must use relative asset paths and hash navigation:

```sh
npm --prefix ../cognition-lab run build:demo
```

Inspect `../cognition-lab/dist-demo/` before copying. It should contain only the static demo entry and its assets. Never copy the repository, its environment files, local storage, recordings, or backend output into `public/`.

From the portfolio root, replace only the existing generated demonstration:

```sh
node --input-type=module <<'NODE'
import { access, cp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
const source = resolve('../cognition-lab/dist-demo');
const destination = resolve('public/cognition-lab');
await access(resolve(source, 'index.html'));
await rm(destination, { recursive: true, force: true });
await cp(source, destination, { recursive: true });
NODE
npm run build
npm test
```

The portfolio build still needs the wishlist client as documented in [implementation](implementation.md). Review the generated-file diff and open `/cognition-lab/` directly, then refresh an internal hash URL. Check the demo in both themes and on a narrow screen before committing the refreshed snapshot.

Vite's existing public-directory middleware resolves the demonstration's directory index in development and preview. Production uses the same `cognition-lab/index.html` entry. Do not add Cognition Lab to the portfolio SPA's route-writing loop, which would overwrite the independent entry with the portfolio shell.

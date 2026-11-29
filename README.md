# krystianschmidt.de

Personal site. Static HTML + CSS, no framework, no build step, no JavaScript, no tracking.
Hosted on Cloudflare Pages.

## Layout

```
public/                 deployed as-is (Cloudflare Pages output directory)
  index.html            the site
  datenschutz.html      privacy policy (DE)
  404.html              not-found page
  _headers              CSP, HSTS and other security headers, cache rules
  assets/site.css       all styles (the CSP forbids inline styles)
  assets/fonts/         Geist Mono, self-hosted (SIL OFL 1.1, see OFL.txt)
  .well-known/security.txt
  og.png, apple-touch-icon.png   rendered from tools/*.html
tools/
  check-site.mjs        link + CSP-compatibility checks (runs in CI)
  render-images.sh      re-renders og.png and apple-touch-icon.png
  og.html, touch-icon.html       image sources
```

## Work on it

```bash
python -m http.server 8787 -d public     # preview at http://127.0.0.1:8787
node tools/check-site.mjs --fix          # links, CSP rules, stylesheet version
npx html-validate@11.23.0 "public/**/*.html"
bash tools/render-images.sh              # after changing tools/og.html
```

Rules that keep the CSP intact: no `style="…"`, no `<style>`, no inline `<script>`,
no `on…=` handlers, no resources from other origins. `check-site.mjs` fails on each of them.

The stylesheet is linked as `site.css?v=<hash of its content>`. Cloudflare lets browsers
cache it for hours, so every CSS change needs a new URL. `--fix` updates the version in all
pages; without it, a stale version fails the check (and CI).

## Cloudflare Pages settings

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | *(empty)* |
| Build output directory | `public` |
| Production branch | `main` |

## Credits

- Font: [Geist Mono](https://github.com/vercel/geist-font), SIL Open Font License 1.1 (`public/assets/fonts/OFL.txt`).
- Service logos in the homelab section (`public/assets/logos/`), shown in their original colours:
  - [Dashboard Icons](https://github.com/homarr-labs/dashboard-icons) (Apache License 2.0, copy in
    `public/assets/logos/LICENSE-dashboard-icons.txt`): Cloudflare, Let's Encrypt, Nginx Proxy Manager,
    CrowdSec, WireGuard, Pi-hole, Raspberry Pi, Grafana, Uptime Kuma, Jellyfin, OpenAI (used for Codex)
    and the Hermes Agent mark (set to a light fill for the dark background).
  - [Simple Icons](https://simpleicons.org) (CC0 1.0) in the brand colour: Docker, Portainer, Prometheus,
    GitHub Actions.
  - Immich: the official logo from the [Immich repository](https://github.com/immich-app/immich).
  - The drive glyph is drawn for this site.
  All logos are trademarks of their respective owners.

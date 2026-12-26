/** @jsxImportSource hono/jsx */
import { Hono } from "hono";
import { raw } from "hono/html";
import type { FC, PropsWithChildren } from "hono/jsx";
import { parse as parseYaml } from "yaml";
import { useStorage } from "nitro/storage";

const app = new Hono();
const canonical = "https://map.purduehackers.com/";
const title = "Purdue Hackers sitemap | Projects, events and tools";
const description =
  "Explore Purdue Hackers websites, from the event calendar and student projects to funding, community tools and exhibitions.";

// Keep this short. Only link to sites currently included in the public directory.
const highlights = [
  ["www", "Purdue Hackers"],
  ["events", "Events"],
  ["ships", "Student projects"],
  ["grants", "µgrants"],
  ["blog", "Blog"],
  ["ring", "Member websites"],
  ["shelter", "Projects to adopt"],
  ["commit", "Commit Overflow"],
  ["bento", "BENTO 🍱"],
  ["spill", "spill ≋"],
  ["burst", "BURST ✷"],
] as const;

const Layout: FC<PropsWithChildren<{ css: string }>> = ({ css, children }) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:type" content="website" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;700&display=swap"
        rel="stylesheet"
      />
      <style>{raw(css)}</style>
    </head>
    <body>{children}</body>
  </html>
);

async function loadZones(): Promise<{ domain: string; subdomains: string[] }[]> {
  const storage = useStorage("assets/zones");
  const subdomains: string[] = [];

  for (const filename of await storage.getKeys()) {
    if (filename === "_zone.yaml") continue;
    if (!filename.endsWith(".yaml")) continue;
    const content = (await storage.getItem(filename)) as string;
    const parsed = parseYaml(content) as { show_on_web?: boolean };
    if (parsed?.show_on_web !== undefined && !parsed.show_on_web) continue;
    subdomains.push(filename.replace(/\.yaml$/, ""));
  }

  subdomains.sort();
  return [{ domain: "purduehackers.com", subdomains }];
}

app.get("/robots.txt", (c) =>
  c.text(`User-agent: *\nDisallow: /api/\n\nSitemap: ${canonical}sitemap.xml\n`),
);

app.get("/sitemap.xml", (c) => {
  c.header("Content-Type", "application/xml; charset=utf-8");
  return c.body(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${canonical}</loc></url>
</urlset>
`);
});

app.get("/api/zones", async (c) => {
  const zones = await loadZones();
  return c.json(zones);
});

app.get("/", async (c) => {
  const subdomains = (await loadZones()).flatMap((zone) => zone.subdomains);
  const storage = useStorage("assets/web");
  const css = (await storage.getItem("style.css")) as string;
  const clientScript = (await storage.getItem("client.js")) as string;

  return c.html(
    <Layout css={css}>
      <main>
        <h1>Purdue Hackers Sitemap</h1>
        <p class="description">
          Explore Purdue Hackers websites. The list comes from our{" "}
          <a href="https://github.com/purduehackers/dns">public DNS configuration</a>.
        </p>
        <nav aria-label="Featured Purdue Hackers sites">
          {highlights
            .filter(([name]) => subdomains.includes(name))
            .map(([name, label]) => (
              <a
                href={`https://${name}.purduehackers.com/`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
              </a>
            ))}
        </nav>
        <div id="app" />
      </main>
      <script>{raw(clientScript)}</script>
    </Layout>,
  );
});

export default app;

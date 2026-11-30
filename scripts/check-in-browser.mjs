import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const help = `Usage: node scripts/check-in-browser.mjs [http://localhost:3000]

Start the site in another terminal with npm run dev, or serve the out/ directory after npm run build.
Install the optional browser tools from the project directory:
  npm install --no-save --package-lock=false playwright
  npx playwright install chromium

Checks all routes on desktop and mobile, exercises homepage controls, and saves homepage
screenshots at 1440px, 768px and 390px under docs/design-references/qa/.`;

const screenshots = new URL("../docs/design-references/qa/", import.meta.url);
const manifest = new URL("../src/content/routes.json", import.meta.url);
const widths = [1440, 768, 390];

function pathOf(url) {
  return new URL(url).pathname.replace(/\/+$/, "") || "/";
}

async function mounted(page) {
  await page.locator("#app[data-v-app] #content").waitFor();
  await page.locator("#app header.tr-default-enter-to button[aria-label='Menu Toggle']").waitFor();
  await page.waitForFunction(() => Boolean(document.querySelector("#content h1")?.textContent.trim()));
}

async function visit(page, origin, path, entry) {
  const response = await page.goto(new URL(path, origin).href, { waitUntil: "load" });
  assert.equal(response?.status(), 200, path + " HTTP status");
  assert.equal(pathOf(page.url()), path, path + " destination");
  await mounted(page);
  assert.equal(await page.title(), entry.title, path + " page title");
}

async function checkHome(page, width, routes) {
  await page.getByRole("button", { name: "Accept all", exact: true }).click();
  await page.evaluate(() => document.fonts.ready);
  // The static word layer takes over once the source heading's entrance finishes.
  await page.waitForFunction(() => {
    const animated = document.querySelector("#section-1 h1 span[aria-hidden=true]");
    return animated && getComputedStyle(animated).opacity === "0";
  });
  await page.screenshot({ path: fileURLToPath(new URL("home-" + width + ".png", screenshots)) });
  if (width === 768) return;

  const pagers = page.locator('[aria-label="Bulletin pagination"] button');
  const active = page.locator('#section-1 [role="listitem"][aria-current="true"]');
  const initial = await active.getAttribute("href");
  await pagers.last().click();
  await page.waitForFunction(previous =>
    document.querySelector('#section-1 [role="listitem"][aria-current="true"]')?.getAttribute("href") !== previous, initial);
  await pagers.first().click();
  assert.equal(await active.getAttribute("href"), initial, "Bulletin return");

  const newsletter = page.locator('footer a[href="#newsletter"]');
  await newsletter.click();
  const email = page.getByRole("textbox", { name: "Email", exact: true });
  await page.waitForFunction(() => document.activeElement?.matches("input[type=email]"));
  await email.fill("preview@example.invalid");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await page.getByText("Demo complete. No email was sent.", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Close Newsletter" }).click();
  await page.waitForFunction(() => document.activeElement?.matches('footer a[href="#newsletter"]'));

  const toggle = page.getByRole("button", { name: "Menu Toggle" });
  const menu = page.getByRole("navigation", { name: "Main menu" });
  await toggle.click();
  await menu.waitFor();
  await toggle.click();
  await menu.waitFor({ state: "hidden" });
  await toggle.click();
  const about = menu.locator('a[href="/about"], a[href="/about/"]');
  await Promise.all([page.waitForURL(url => pathOf(url) === "/about"), about.click()]);
  await mounted(page);
  assert.equal(await page.title(), routes["/about"].title);
  await page.goBack({ waitUntil: "load" });
  await mounted(page);
  assert.equal(pathOf(page.url()), "/", "Back from About");
}

async function run() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) return console.log(help);
  if (args.length > 1) throw new Error(help);
  const base = new URL(args[0] || "http://localhost:3000");
  if (!["http:", "https:"].includes(base.protocol)) throw new Error("Pass an HTTP(S) server URL.");
  const routes = JSON.parse(await readFile(manifest, "utf8"));
  const { chromium } = await import("playwright").catch(() => {
    throw new Error("Install Playwright first.\n" + help);
  });
  const browser = await chromium.launch().catch(error => {
    throw new Error("Chromium could not start. Run npx playwright install chromium and check host permissions.\n" + error.message);
  });
  try {
    await mkdir(screenshots, { recursive: true });
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
      try {
        const errors = [];
        // Keep this UI-only check local, including when a page contains an original-site link.
        await context.route(/^https?:/, route => {
          const request = route.request();
          const url = new URL(request.url());
          if (url.origin === base.origin && (url.pathname.startsWith("/__nextjs") || url.pathname === "/_next/webpack-hmr")) {
            return route.continue();
          }
          if (url.origin !== base.origin || !["GET", "HEAD"].includes(request.method())) {
            errors.push("Unexpected request " + request.method() + " " + request.url());
            return route.abort();
          }
          return route.continue();
        });
        const page = await context.newPage();
        page.on("pageerror", error => errors.push(pathOf(page.url()) + " " + error.message));
        await visit(page, base.origin, "/", routes["/"]);
        await checkHome(page, width, routes);
        if (width !== 768) {
          for (const [path, entry] of Object.entries(routes)) {
            if (path !== "/") await visit(page, base.origin, path, entry);
          }
        }
        assert.deepEqual(errors, [], "Browser errors at " + width + "px");
        console.log(width + "px passed");
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log(Object.keys(routes).length + " routes checked. Screenshots: " + fileURLToPath(screenshots));
}

run().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});

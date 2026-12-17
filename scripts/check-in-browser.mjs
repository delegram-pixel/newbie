import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const help = `Usage: node scripts/check-in-browser.mjs [http://localhost:3000]

Start the site in another terminal with yarn dev, or run yarn start after yarn build.
Install Chromium from the project directory:
  yarn playwright install chromium

Checks all routes on desktop and mobile, exercises homepage controls, and saves homepage
screenshots at 1440px, 768px, 390px and 320px in the system temporary directory.`;

const screenshots = pathToFileURL(tmpdir() + "/newbie-template-qa/");
const routes = [
  "/", "/about", "/the-cic", "/team-and-governance", "/founders", "/our-work", "/impact",
  "/resources", "/events", "/get-involved", "/volunteer", "/partners", "/donate", "/contact",
  "/safeguarding", "/privacy", "/media", "/cookie-policy", "/podcast",
  "/projects", "/official-world-record-attempt",
];
const knownRoutes = new Set([...routes, "/official-world-record-attempt/book"]);
const widths = [1440, 768, 390, 320];

function pathOf(url) {
  return new URL(url).pathname.replace(/\/+$/, "") || "/";
}

async function mounted(page) {
  await page.locator("#app[data-v-app] #content").waitFor();
  await page.locator("#app header.tr-default-enter-to button[aria-label='Menu Toggle']").waitFor();
  await page.waitForFunction(() => Boolean(document.querySelector("#content h1")?.textContent.trim()));
}

async function visit(page, origin, route) {
  const response = await page.goto(new URL(route === "/" ? route : route + "/", origin).href, { waitUntil: "load" });
  assert.equal(response?.status(), 200, route + " HTTP status");
  assert.equal(pathOf(page.url()), route, route + " destination");
  await mounted(page);
  assert.match(await page.title(), /The Newbie Parent/, route + " page title");
  const internalLinks = await page.locator("#app a[href]").evaluateAll((links) => links
    .filter((link) => link.origin === location.origin)
    .map((link) => link.pathname.replace(/\/+$/, "") || "/"));
  assert.deepEqual([...new Set(internalLinks.filter((link) => !knownRoutes.has(link)))], [], route + " has unknown internal links");
}

async function checkNavbarLogo(page, width) {
  const image = page.locator("header a[data-seamless]").getByRole("img", { name: "The Newbie Parent", exact: true });
  const box = await image.evaluate(async (img) => {
    await img.decode();
    const { width, bottom } = img.getBoundingClientRect();
    return { width, bottom, opacity: getComputedStyle(img).opacity };
  });
  assert.equal(box.opacity, "1", "Navbar logo artwork is visible");
  const [minWidth, maxWidth] = width >= 1280 ? [136, 144] : [96, 140];
  assert(box.width >= minWidth && box.width <= maxWidth, width + "px navbar logo has an unexpected size");
  return box;
}

async function checkHome(page, width) {
  await page.getByRole("button", { name: "Accept all", exact: true }).click();
  await page.evaluate(() => document.fonts.ready);
  // The static word layer takes over once the source heading's entrance finishes.
  await page.waitForFunction(() => {
    const animated = document.querySelector("#section-1 h1 span[aria-hidden=true]");
    return animated && getComputedStyle(animated).opacity === "0";
  });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + "px home exceeds viewport");
  await checkNavbarLogo(page, width);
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
  await page.waitForFunction(() => {
    const link = document.querySelector('nav[aria-label="Main menu"] a');
    if (!link) return false;
    const { left, right } = link.getBoundingClientRect();
    return left >= 0 && right <= window.innerWidth;
  });
  const logo = await checkNavbarLogo(page, width);
  const aboutLink = await menu.getByRole("link", { name: "About us", exact: true }).boundingBox();
  assert(aboutLink && aboutLink.y > logo.bottom, "Navbar logo clears the first open menu link");
  await page.screenshot({ path: fileURLToPath(new URL("menu-" + width + ".png", screenshots)) });
  await toggle.click();
  await menu.waitFor({ state: "hidden" });
  await toggle.click();
  const about = menu.locator('a[href="/about"], a[href="/about/"]');
  await Promise.all([page.waitForURL(url => pathOf(url) === "/about"), about.click()]);
  await mounted(page);
  assert.match(await page.title(), /Every family deserves support.*The Newbie Parent/);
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
  const { chromium } = await import("playwright").catch(() => {
    throw new Error("Install project dependencies with yarn install --immutable.\n" + help);
  });
  const browser = await chromium.launch().catch(error => {
    throw new Error("Chromium could not start. Run yarn playwright install chromium and check host permissions.\n" + error.message);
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
          if (request.resourceType() === "script" && (
            (url.origin === base.origin && url.pathname === "/_vercel/insights/script.js") ||
            url.href === "https://va.vercel-scripts.com/v1/script.debug.js"
          )) {
            return route.fulfill({ contentType: "application/javascript", body: "" });
          }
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
        page.on("response", response => {
          if (response.url().startsWith(base.origin) && response.status() >= 400) {
            errors.push(response.status() + " " + response.url());
          }
        });
        await visit(page, base.origin, "/");
        await checkHome(page, width);
        if (width === 1440 || width === 390) {
          for (const route of routes.slice(1)) {
            await visit(page, base.origin, route);
          }
          await visit(page, base.origin, "/podcast");
          assert.equal(await page.locator('#content a[href^="https://www.youtube.com/watch?"]').count(), 14);
          await page.screenshot({ path: fileURLToPath(new URL("podcast-" + width + ".png", screenshots)) });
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
  console.log(routes.length + " routes checked. Screenshots: " + fileURLToPath(screenshots));
}

run().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});

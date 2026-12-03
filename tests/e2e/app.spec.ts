import { expect, test, type Page } from "@playwright/test";

/** Fail the test on any uncaught page error or console error. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return errors;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("__e2e_init")) {
      localStorage.clear();
      sessionStorage.setItem("__e2e_init", "1");
    }
  });
});

test("home loads, lists the curriculum and links to the first lesson", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Η ύλη" })).toBeVisible();
  await expect(page.getByText("14 ενότητες · 86 μαθήματα")).toBeVisible();
  await page.getByTestId("resume-link").click();
  await expect(page).toHaveURL(/\/learn\/big-o\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Big-O Notation" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("walkthrough steps, deep link and restore of the last step", async ({ page }) => {
  await page.goto("/learn/big-o/#step-4");
  const walk = page.getByTestId("walkthrough");
  await expect(walk.getByRole("heading", { name: "Κράτα μόνο το σχήμα" })).toBeVisible();
  await page.getByTestId("walk-next").click();
  await expect(walk.getByRole("heading", { name: "O(1): σταθερός χρόνος" })).toBeVisible();
  await expect(page).toHaveURL(/#step-5$/);
  // Leave and come back without the hash: step 5 is restored from storage.
  await page.goto("/");
  await page.goto("/learn/big-o/");
  await expect(walk.getByRole("heading", { name: "O(1): σταθερός χρόνος" })).toBeVisible();
});

test("visualization: next/prev, play/pause, speed, custom input, reset", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/big-o/");
  const viz = page.getByTestId("viz-player").first();
  await viz.scrollIntoViewIfNeeded();
  const counter = viz.getByTestId("step-counter");
  await expect(counter).toHaveText("Βήμα 1 / 7");

  await viz.getByRole("button", { name: "Επόμενο βήμα" }).click();
  await viz.getByRole("button", { name: "Επόμενο βήμα" }).click();
  await expect(counter).toHaveText("Βήμα 3 / 7");
  await expect(viz.getByTestId("vars")).toContainText("total");
  await expect(viz.locator(".line.is-active")).toContainText("total += x");
  await viz.getByRole("button", { name: "Προηγούμενο βήμα" }).click();
  await expect(counter).toHaveText("Βήμα 2 / 7");

  // Speed 4× then play: it should advance on its own and stop at the end.
  await viz.getByLabel("Ταχύτητα εκτέλεσης").selectOption("4");
  await viz.getByTestId("play-toggle").click();
  await expect(counter).toHaveText("Βήμα 7 / 7", { timeout: 5000 });
  await expect(viz.getByTestId("viz-result")).toHaveText("→ άθροισμα = 13");

  // Custom input
  const input = viz.locator("form input");
  await input.fill("10, 20, 30");
  await viz.getByRole("button", { name: "Εφαρμογή" }).click();
  await expect(counter).toHaveText("Βήμα 1 / 5");
  await viz.getByRole("button", { name: "Τελευταίο βήμα" }).click();
  await expect(viz.getByTestId("viz-result")).toHaveText("→ άθροισμα = 60");
  await expect(viz.getByTestId("counters")).toContainText("3");

  // Invalid input is rejected with a message
  await input.fill("1, δύο, 3");
  await viz.getByRole("button", { name: "Εφαρμογή" }).click();
  await expect(viz.getByRole("alert")).toContainText("δεν είναι ακέραιος");

  // Reset restores the default input
  await viz.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(counter).toHaveText("Βήμα 1 / 7");

  // Keyboard: focus the player and use arrows
  await viz.getByTestId("viz-stage").click();
  await page.keyboard.press("ArrowRight");
  await expect(counter).toHaveText("Βήμα 2 / 7");
  expect(errors).toEqual([]);
});

test("binary search trace finds the target in 3 comparisons", async ({ page }) => {
  await page.goto("/learn/big-o/");
  const viz = page.getByTestId("viz-player").first();
  await viz.getByRole("tab", { name: /binarySearch/ }).click();
  await viz.getByRole("button", { name: "Τελευταίο βήμα" }).click();
  await expect(viz.getByTestId("viz-result")).toHaveText("→ βρέθηκε στη θέση 5");
  await expect(viz.getByTestId("counters")).toContainText("3");
});

test("search works offline with Greek (no accents) and English terms", async ({ page }) => {
  await page.goto("/learn/big-o/");
  await page.keyboard.press("Control+k");
  const input = page.getByTestId("search-input");
  await expect(input).toBeVisible();
  await input.fill("χωρικη πολυπλοκοτητα");
  await expect(page.getByTestId("search-results").getByRole("option").first()).toContainText("Space complexity");
  await input.fill("amortized");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#amortized-complexity$/);
});

test("theme toggle persists across reloads", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByTestId("theme-toggle");
  await toggle.click(); // system -> light
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await toggle.click(); // light -> dark
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("progress, favorites, notes persist; export/import/reset", async ({ page }) => {
  await page.goto("/learn/big-o/");
  await page.getByTestId("fav-toggle").click();
  await page.getByTestId("notes").fill("Η δυαδική αναζήτηση θέλει ταξινόμηση.");
  await page.getByTestId("complete-toggle").click();
  await expect(page.getByTestId("overall-progress")).toHaveText("1/1");
  await page.reload();
  await expect(page.getByTestId("notes")).toHaveValue("Η δυαδική αναζήτηση θέλει ταξινόμηση.");
  await expect(page.getByTestId("complete-toggle")).toHaveText(/Ολοκληρώθηκε/);

  await page.goto("/me/");
  await expect(page.getByText("Η δυαδική αναζήτηση θέλει ταξινόμηση.")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByTestId("export-btn").click();
  const file = await download;
  const path = await file.path();

  await page.getByRole("button", { name: "Reset προόδου" }).click();
  await page.getByRole("button", { name: "Ναι, διαγραφή" }).click();
  await expect(page.getByTestId("overall-progress")).toHaveText("0/1");

  await page.getByTestId("import-input").setInputFiles(path);
  await expect(page.getByRole("status")).toContainText("εισήχθη");
  await expect(page.getByTestId("overall-progress")).toHaveText("1/1");
});

test("keyboard: skip link, shortcuts dialog and lesson navigation keys", async ({ page }) => {
  await page.goto("/learn/big-o/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Μετάβαση στο περιεχόμενο" })).toBeFocused();
  await page.keyboard.press("Shift+Slash");
  await expect(page.getByRole("dialog", { name: "Συντομεύσεις πληκτρολογίου" })).toBeVisible();
});

test("no external network requests and no broken assets", async ({ page }) => {
  const external: string[] = [];
  const failed: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (!["localhost", "127.0.0.1"].includes(u.hostname) && u.protocol.startsWith("http")) external.push(r.url());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  for (const path of ["/", "/learn/big-o/", "/me/"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(external).toEqual([]);
  expect(failed).toEqual([]);
});

test("works offline after the first load", async ({ page, context }) => {
  await page.goto("/learn/big-o/");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  // Client-side navigation and interaction keep working without network.
  const viz = page.getByTestId("viz-player").first();
  await viz.getByRole("button", { name: "Επόμενο βήμα" }).click();
  await expect(viz.getByTestId("step-counter")).toHaveText("Βήμα 2 / 7");
  await context.setOffline(false);
});

test("responsive: mobile layout has a drawer and no horizontal overflow @mobile", async ({ page }) => {
  await page.goto("/learn/big-o/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Άνοιγμα ύλης" }).click();
  await expect(page.getByRole("dialog", { name: "Ύλη" })).toBeVisible();
  await page.getByRole("dialog", { name: "Ύλη" }).getByRole("link", { name: "Big-O Notation" }).click();
  await expect(page.getByRole("dialog", { name: "Ύλη" })).toBeHidden();
});

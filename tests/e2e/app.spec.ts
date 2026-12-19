import { expect, test, type Page } from "@playwright/test";
import { READY_LESSONS } from "../../src/curriculum/curriculum";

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

test("home loads, lists the curriculum and opens the visual workspace", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Η ύλη" })).toBeVisible();
  await expect(page.getByText("14 ενότητες · 86 μαθήματα")).toBeVisible();
  await page.getByTestId("resume-link").click();
  await expect(page).toHaveURL(/\/learn\/big-o\/(#step-1)?$/);
  await expect(page.getByRole("heading", { level: 1, name: "Big-O Notation" })).toBeVisible();
  await expect(page.getByTestId("tab-visual")).toHaveAttribute("aria-current", "page");
  expect(errors).toEqual([]);
});

test("laptop viewport: stage, timeline and explanation fit on one screen", async ({ page }) => {
  await page.goto("/learn/big-o/");
  const vh = page.viewportSize()!.height;
  for (const id of ["stage", "timeline", "step-panel"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y, id).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `${id} bottom`).toBeLessThanOrEqual(vh + 1);
  }
  const stage = (await page.getByTestId("stage").boundingBox())!;
  expect(stage.height).toBeGreaterThan(480);
  const scroll = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  );
  expect(scroll).toBeLessThanOrEqual(1);
});

test("timeline: deep link, next, keyboard arrows, restore of the last step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/big-o/#step-4");
  const title = page.getByTestId("step-title");
  await expect(title).toHaveText("O(1): σταθερός χρόνος");
  await expect(page.getByTestId("timeline-node-4")).toHaveAttribute("aria-current", "step");
  await page.getByTestId("step-next").click();
  await expect(title).toHaveText("O(log n): λογαριθμικός χρόνος");
  await expect(page).toHaveURL(/#step-5$/);
  await page.keyboard.press("ArrowRight");
  await expect(title).toHaveText("O(n): γραμμικός χρόνος");
  await expect(page.getByTestId("timeline-counter")).toHaveText("Βήμα 6 από 9");
  await page.keyboard.press("ArrowLeft");
  await expect(page).toHaveURL(/#step-5$/);
  await page.getByTestId("timeline-node-2").click();
  await expect(title).toHaveText("Διπλασίασε την είσοδο");
  await expect(page.getByTestId("terraces")).toHaveAttribute("data-n", "4");
  // Leave and come back without the hash: step 2 is restored from storage.
  await page.goto("/");
  await page.goto("/learn/big-o/");
  await expect(title).toHaveText("Διπλασίασε την είσοδο");
  await expect(page).toHaveURL(/#step-2$/);
  expect(errors).toEqual([]);
});

test("one source of truth: diagram, counters, code and text stay in sync during a run", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/big-o/#step-7");
  await expect(page.getByTestId("chip-pairs")).toContainText("28");
  await expect(page.getByTestId("ops-row-pairs")).toContainText("28");
  // The focused function is spotlighted in the code panel.
  await expect(page.locator(".code-block .line.is-focus").first()).toContainText(
    "hasDuplicatePair",
  );
  await page.getByTestId("run-toggle").click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("a[i] == a[j]");
  // Pause mid-run: the pointers on the input array and the counter show the same step.
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("run-toggle")).toHaveText(/Συνέχεια/);
  await expect(page.getByTestId("ptr-i")).toBeAttached();
  await expect(page.getByTestId("ptr-j")).toBeAttached();
  await expect(page.getByTestId("ops-row-pairs")).toContainText("/28");
  const shown = await page.getByTestId("ops-row-pairs").innerText();
  const done = Number(shown.match(/(\d+)\/28/)![1]);
  await expect(page.getByTestId("chip-pairs")).toContainText(`${done} / 28`);
  await expect(page.getByTestId("run-state")).toContainText(`Συγκρίσεις: ${done}`);
  // Resume at 4×: the run finishes on its own.
  await page.getByLabel("Ταχύτητα εκτέλεσης").selectOption("4");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("ops-row-pairs")).toContainText("28/28", { timeout: 15000 });
  await expect(page.locator(".code-block .line.is-active")).toContainText("return false");
  expect(errors).toEqual([]);
});

test("changing n updates cubes, labels, counters and the explanation together", async ({
  page,
}) => {
  await page.goto("/learn/big-o/#step-3");
  await expect(page.getByTestId("n-value")).toHaveText("n=8");
  await page.getByTestId("n-double").click();
  await expect(page.getByTestId("n-value")).toHaveText("n=16");
  await expect(page.getByTestId("terraces")).toHaveAttribute("data-n", "16");
  await expect(page.getByTestId("chip-pairs")).toContainText("120");
  await expect(page.getByTestId("ops-row-sum")).toContainText("16");
  await expect(page.getByTestId("step-panel")).toContainText("n = 16");
  await page.keyboard.press("-");
  await expect(page.getByTestId("n-value")).toHaveText("n=8");
  await page.getByTestId("n-slider").fill("5");
  await expect(page.getByTestId("chip-binary")).toContainText("3");
  // Changing step restores that step's own n.
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("n-value")).toHaveText("n=8");
});

test("study tabs: theory, playground, practice and notes", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/big-o/");
  await page.getByTestId("tab-theory").click();
  await expect(page).toHaveURL(/\/learn\/big-o\/theory\/$/);
  await expect(page.getByRole("heading", { name: "Ο τυπικός ορισμός της Big O" })).toBeVisible();
  await page.getByTestId("tab-playground").click();
  await expect(page.getByTestId("viz-player").first()).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη εκτέλεσης" })).toBeVisible();
  await page.getByTestId("tab-notes").click();
  await expect(page.getByTestId("notes")).toBeVisible();
  expect(errors).toEqual([]);
});

test("playground: operation counter controls, custom input, reset", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/big-o/playground/");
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

  await viz.getByLabel("Ταχύτητα εκτέλεσης").selectOption("4");
  await viz.getByTestId("play-toggle").click();
  await expect(counter).toHaveText("Βήμα 7 / 7", { timeout: 5000 });
  await expect(viz.getByTestId("viz-result")).toHaveText("→ άθροισμα = 13");

  const input = viz.locator("form input");
  await input.fill("10, 20, 30");
  await viz.getByRole("button", { name: "Εφαρμογή" }).click();
  await expect(counter).toHaveText("Βήμα 1 / 5");
  await viz.getByRole("button", { name: "Τελευταίο βήμα" }).click();
  await expect(viz.getByTestId("viz-result")).toHaveText("→ άθροισμα = 60");

  await input.fill("1, δύο, 3");
  await viz.getByRole("button", { name: "Εφαρμογή" }).click();
  await expect(viz.getByRole("alert")).toContainText("δεν είναι ακέραιος");

  await viz.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(counter).toHaveText("Βήμα 1 / 7");

  await viz.getByRole("tab", { name: /binarySearch/ }).click();
  await viz.getByRole("button", { name: "Τελευταίο βήμα" }).click();
  await expect(viz.getByTestId("viz-result")).toHaveText("→ βρέθηκε στη θέση 5");
  await expect(viz.getByTestId("counters")).toContainText("3");
  expect(errors).toEqual([]);
});

test("search works offline with Greek (no accents) and English terms, across tabs and steps", async ({
  page,
}) => {
  await page.goto("/learn/big-o/");
  await page.keyboard.press("Control+k");
  const input = page.getByTestId("search-input");
  await expect(input).toBeVisible();
  await input.fill("χωρικη πολυπλοκοτητα");
  await expect(page.getByTestId("search-results").getByRole("option").first()).toContainText(
    "Space complexity",
  );
  await input.fill("amortized");
  await page.keyboard.press("Enter");
  // the dedicated lesson ranks first since chapter 6
  await expect(page).toHaveURL(/\/learn\/dynamic-arrays\/theory\/#.*amortized/);
  await page.keyboard.press("Control+k");
  await input.fill("λογαριθμικος χρονος");
  await expect(page.getByTestId("search-results")).toContainText("Βήμα 5");
});

test("memory: dereference run syncs board, code, table and result", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/memory/#step-4");
  await expect(page.getByTestId("step-title")).toHaveText("Ακολούθησε τον δείκτη");
  await expect(page.getByTestId("holds-p")).toContainText("→ 108");
  await page.getByLabel("Ταχύτητα εκτέλεσης").selectOption("4");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("result-chip")).toContainText("τιμή = 42", { timeout: 6000 });
  await expect(page.locator(".code-block .line.is-active")).toContainText("p[0]");
  await expect(page.getByTestId("run-state")).toContainText("Άλματα: 1");
  // Next step: write through the pointer changes x.
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("holds-x")).toContainText("7");
  expect(errors).toEqual([]);
});

test("memory: a[i] address arithmetic, out of bounds and NullPointerException", async ({
  page,
}) => {
  await page.goto("/learn/memory/#step-8");
  await expect(page.getByTestId("i-value")).toHaveText("a[2]");
  await page.getByLabel("Ταχύτητα εκτέλεσης").selectOption("4");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("result-chip")).toContainText("τιμή = 1", { timeout: 8000 });
  await page.getByTestId("i-inc").click();
  await page.getByTestId("i-inc").click();
  await expect(page.getByTestId("step-panel")).toContainText("ArrayIndexOutOfBoundsException");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("error-chip")).toContainText("ArrayIndexOutOfBoundsException", {
    timeout: 8000,
  });
  await page.getByTestId("step-next").click();
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("error-chip")).toHaveText("NullPointerException", {
    timeout: 12000,
  });
  await expect(page.getByTestId("holds-b")).toContainText("→ 128");
});

test("memory playground: pointer lab follows the same rules", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/memory/playground/");
  const lab = page.getByTestId("pointer-lab");
  await expect(lab.getByTestId("op-pX")).toBeDisabled();
  await lab.getByTestId("op-setX").click();
  await lab.getByTestId("op-pX").click();
  await lab.getByLabel("Τιμή για εγγραφή").fill("21");
  await lab.getByTestId("op-writeP").click();
  await expect(lab.getByTestId("lab-message")).toContainText("21");
  await lab.getByTestId("op-pNull").click();
  await lab.getByTestId("op-readP").click();
  await expect(lab.getByTestId("lab-message")).toContainText("NullPointerException");
  await expect(lab.getByTestId("op-setX")).toBeDisabled();
  await lab.getByRole("button", { name: "Αναίρεση" }).click();
  await expect(lab.getByTestId("op-setX")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("recursion: frames pile up, base case, unwinding and overflow", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/recursion/#step-3");
  await expect(page.getByTestId("call-stack")).toHaveAttribute("data-depth", "4");
  await expect(page.getByTestId("running")).toHaveText("fact(1)");
  await expect(page.getByTestId("waiting")).toContainText("fact(4)");
  await page.getByTestId("n-inc").click();
  await expect(page.getByTestId("call-stack")).toHaveAttribute("data-depth", "5");
  await expect(page.getByTestId("step-panel")).toContainText("στα 5 frames");
  // step 6: result
  await page.getByTestId("timeline-node-6").click();
  await expect(page.getByTestId("result-chip")).toContainText("fact(4) = 24");
  // step 7: run until StackOverflowError
  await page.keyboard.press("ArrowRight");
  await page.getByLabel("Ταχύτητα εκτέλεσης").selectOption("4");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("overflow-chip")).toBeAttached({ timeout: 6000 });
  await expect(page.getByTestId("depth")).toContainText("7");
  await expect(page.locator(".code-block .line.is-active")).toContainText("factBroken(n - 1)");
  expect(errors).toEqual([]);
});

test("recursion: fib call tree with run, and the memo lab", async ({ page }) => {
  await page.goto("/learn/recursion/#step-9");
  await expect(page.getByTestId("call-tree")).toBeVisible();
  await expect(page.locator("[data-testid=call-tree] [data-node]")).toHaveCount(15);
  await expect(page.getByTestId("counters")).toContainText("Κλήσεις: 15");
  await page.goto("/learn/recursion/playground/");
  const lab = page.getByTestId("fib-lab");
  await expect(lab.getByTestId("fib-stats")).toContainText("Χωρίς memo: 25");
  await expect(lab.locator("[data-node]")).toHaveCount(25);
  await lab.getByTestId("fib-memo").check();
  await expect(lab.locator("[data-node]")).toHaveCount(11);
  await expect(lab.locator("[data-memo]")).toHaveCount(3);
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
  const total = READY_LESSONS.length;
  await page.goto("/learn/big-o/notes/");
  await page.getByTestId("fav-toggle").click();
  await page.getByTestId("notes").fill("Η δυαδική αναζήτηση θέλει ταξινόμηση.");
  await page.getByTestId("complete-toggle").click();
  await expect(page.getByTestId("overall-progress")).toHaveText(`1/${total}`);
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
  await expect(page.getByTestId("overall-progress")).toHaveText(`0/${total}`);

  await page.getByTestId("import-input").setInputFiles(path);
  await expect(page.getByRole("status")).toContainText("εισήχθη");
  await expect(page.getByTestId("overall-progress")).toHaveText(`1/${total}`);
});

test("keyboard: skip link, shortcuts dialog, sidebar toggle", async ({ page }) => {
  await page.goto("/learn/big-o/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Μετάβαση στο περιεχόμενο" })).toBeFocused();
  await page.keyboard.press("Shift+Slash");
  await expect(page.getByRole("dialog", { name: "Συντομεύσεις πληκτρολογίου" })).toBeVisible();
  await page.keyboard.press("Escape");
  const before = (await page.getByTestId("stage").boundingBox())!.width;
  // The "\\" shortcut toggles the curriculum sidebar (same as the toolbar button).
  await page.keyboard.press("Backslash");
  await expect(page.getByTestId("sidebar")).toBeHidden();
  await expect
    .poll(async () => (await page.getByTestId("stage").boundingBox())!.width)
    .toBeGreaterThan(before + 150);
  await page.reload();
  await expect(page.getByTestId("sidebar")).toBeHidden();
  await page.getByTestId("sidebar-toggle").click();
  await expect(page.getByTestId("sidebar")).toBeVisible();
});

test("no external network requests and no broken assets", async ({ page }) => {
  // visits every route of every ready lesson: grows with the curriculum
  test.setTimeout(READY_LESSONS.length * 8_000);
  const external: string[] = [];
  const failed: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (!["localhost", "127.0.0.1"].includes(u.hostname) && u.protocol.startsWith("http"))
      external.push(r.url());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  // every ready lesson, in every study mode
  const paths = [
    "/",
    "/me/",
    ...READY_LESSONS.flatMap((l) =>
      ["", "theory/", "playground/", "practice/", "notes/"].map((t) => `/learn/${l.id}/${t}`),
    ),
  ];
  for (const path of paths) {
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
  // Interaction keeps working without network.
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("timeline-counter")).toHaveText("Βήμα 2 από 9");
  await page.getByTestId("n-double").click();
  await expect(page.getByTestId("terraces")).toHaveAttribute("data-n", "8");
  await context.setOffline(false);
});

test("responsive: mobile layout has a drawer and no horizontal overflow @mobile", async ({
  page,
}) => {
  await page.goto("/learn/big-o/");
  await expect(page.getByTestId("stage")).toBeVisible();
  await expect(page.getByTestId("timeline")).toBeAttached();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("step-title")).toHaveText("Διπλασίασε την είσοδο");
  await page.getByRole("button", { name: "Άνοιγμα ύλης" }).click();
  await expect(page.getByRole("dialog", { name: "Ύλη" })).toBeVisible();
  await page
    .getByRole("dialog", { name: "Ύλη" })
    .getByRole("link", { name: "Big-O Notation" })
    .click();
  await expect(page.getByRole("dialog", { name: "Ύλη" })).toBeHidden();
});

test("divide & conquer: shape, merge run, level costs and search stay in sync", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/divide-and-conquer/#step-2");
  const tree = page.getByTestId("split-tree");
  await expect(tree).toHaveAttribute("data-nodes", "3");
  await page.getByTestId("n-dec").click();
  await expect(page.getByTestId("n-value")).toHaveText("n = 7");
  await expect(tree.locator("[data-node='1']")).toHaveAttribute("data-values", "38,27,43");
  await page.keyboard.press("ArrowRight");
  await expect(tree).toHaveAttribute("data-nodes", "13");
  await expect(page.getByTestId("shape-panel")).toContainText("4");
  // step 4: the real run, with the code line and counters following it
  await page.getByTestId("n-inc").click();
  await page.getByTestId("timeline-node-4").click();
  await expect(tree.locator("[data-node='0']")).toHaveAttribute(
    "data-values",
    "3,9,10,16,27,38,43,82",
  );
  await page.getByTestId("run-toggle").click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("out[k++] = l[i++]", {
    timeout: 8000,
  });
  await page.getByTestId("run-toggle").click(); // pause
  // the run may have moved on before the pause: step back to a frame that compares two heads
  await expect(async () => {
    const heads = tree.locator("[data-head]");
    if (!(await heads.count()))
      await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
    await expect(heads.first()).toBeAttached({ timeout: 300 });
  }).toPass({ timeout: 8000 });
  await expect(page.getByTestId("counters")).toContainText("Εγγραφές");
  // step 5: per-level costs from the trace
  await page.getByTestId("timeline-node-5").click();
  await expect(page.getByTestId("levels-total")).toHaveText("24");
  await expect(page.getByTestId("level-chip-3")).toContainText("εγγρ. 0");
  // step 6: binary search with a missing target
  await page.getByTestId("timeline-node-6").click();
  await expect(page.getByTestId("search-result")).toHaveText("θέση 5");
  for (let i = 0; i < 3; i++) await page.getByTestId("target-next").click();
  await expect(page.getByTestId("target-value")).toContainText("λείπει");
  await expect(page.getByTestId("search-result")).toHaveText("δεν βρέθηκε");
  await expect(tree.locator("[data-status=discarded]")).toHaveCount(3);
  // everything still fits on a laptop screen
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("divide & conquer: tabs and the lab with custom input", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/divide-and-conquer/#step-7");
  await expect(page.getByTestId("compare-table")).toContainText("Quickselect");
  await page.getByTestId("step-finish").click();
  await expect(page).toHaveURL(/\/theory\/$/);
  await expect(page.getByRole("heading", { name: /Master Theorem/ })).toBeVisible();
  await page.getByTestId("tab-playground").click();
  const lab = page.getByTestId("divide-lab");
  await lab.getByRole("button", { name: "Περιττό μήκος" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("[-4, 0, 3, 7, 9]");
  await lab.getByLabel("Είσοδος").fill("5, 1, 5, 2");
  await lab.getByRole("button", { name: "Εφαρμογή" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("[1, 2, 5, 5]");
  await lab.getByRole("tab", { name: "Binary Search" }).click();
  await lab.getByLabel("Στόχος").fill("2");
  await lab.getByRole("button", { name: "Αναζήτηση" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("θέση 1");
  await lab.getByLabel("Στόχος").fill("4");
  await lab.getByRole("button", { name: "Αναζήτηση" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("δεν υπάρχει");
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("divide & conquer: mobile stage shows the tree without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/divide-and-conquer/#step-4");
  await expect(page.getByTestId("split-tree")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("arrays: read jump, search, insert/remove shifts and overflow stay in sync", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/arrays/#step-1");
  const shelf = page.getByTestId("array-shelf");
  await expect(shelf).toHaveAttribute("data-size", "5");
  await expect(page.getByTestId("base-tag")).toContainText("@100");
  // step 2: a[i] by address arithmetic, for any i
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("addr-chip")).toHaveText("a[3] = 25");
  await page.getByTestId("param-next").click();
  await expect(page.getByTestId("addr-chip")).toHaveText("a[4] = 31");
  await expect(page.getByTestId("step-panel")).toContainText("100 + 16 = 116");
  // step 3: linear search, then a missing value
  await page.getByTestId("timeline-node-3").click();
  await expect(page.getByTestId("compare-chip")).toHaveText("✓ θέση 3");
  await expect(page.locator("[data-counter=comparisons]")).toContainText("4");
  await page.getByTestId("param-next").click();
  await page.getByTestId("param-next").click();
  await expect(page.getByTestId("param-value")).toContainText("λείπει");
  await expect(page.getByTestId("missing-chip")).toBeAttached();
  // step 4: insert — run shows the shift with the synced code line
  await page.getByTestId("timeline-node-4").click();
  await expect(shelf.locator("[data-index='2']")).toHaveAttribute("data-value", "15");
  await expect(page.locator("[data-counter=moves]")).toContainText("3");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("move-chip")).toBeAttached({ timeout: 4000 });
  await expect(page.locator(".code-block .line.is-active")).toContainText("a[k + 1] = a[k]");
  await page.getByTestId("run-toggle").click(); // pause
  await page.getByTestId("param-prev").click();
  await page.getByTestId("param-prev").click();
  await expect(page.getByTestId("param-value")).toHaveText("θέση i = 0");
  await expect(page.locator("[data-counter=moves]")).toContainText("5");
  // step 5: remove closes the hole
  await page.getByTestId("timeline-node-5").click();
  await expect(shelf).toHaveAttribute("data-size", "5");
  await expect(page.locator("[data-counter=moves]")).toContainText("4");
  await expect(shelf.locator("[data-role=moved]")).toHaveCount(4);
  // step 7: full, the neighbour's memory blocks the next append
  await page.getByTestId("timeline-node-7").click();
  await expect(page.getByTestId("size-tag")).toContainText("γεμάτος");
  await expect(page.getByTestId("neighbour")).toHaveAttribute("data-overflow", "true");
  await expect(page.getByTestId("neighbour-tag")).toContainText("δεν χωρά");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("arrays: tabs and the lab keeps contents between operations", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/arrays/playground/");
  const lab = page.getByTestId("array-lab");
  await lab.getByLabel("Index i").fill("0");
  await lab.getByLabel("Τιμή x").fill("5");
  await lab.getByTestId("lab-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("5 μετακινήσεις");
  await expect(lab.getByTestId("lab-stats")).toContainText("[5, 7, 12, 19, 25, 31]");
  await lab.getByRole("tab", { name: "append(x)" }).click();
  await lab.getByTestId("lab-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("0 μετακινήσεις");
  await lab.getByTestId("lab-apply").click();
  await expect(lab.getByTestId("lab-message")).toContainText("δεν μπορεί να μεγαλώσει");
  await lab.getByRole("tab", { name: "get(i)" }).click();
  await lab.getByLabel("Index i").fill("6");
  await lab.getByTestId("lab-apply").click();
  await expect(lab.getByTestId("lab-message")).toContainText("124");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Ο τύπος της διεύθυνσης" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("arrays: mobile stage shows the shelf without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/arrays/#step-4");
  await expect(page.getByTestId("array-shelf")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("dynamic arrays: full block, new block, copy, swap and amortized cost stay in sync", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/dynamic-arrays/#step-1");
  const scene = page.getByTestId("grow-scene");
  await expect(scene).toHaveAttribute("data-size", "2");
  await expect(scene).toHaveAttribute("data-capacity", "3");
  // step 3: no room, the value waits over the neighbour
  await page.getByTestId("timeline-node-3").click();
  await expect(page.getByTestId("neighbour")).toHaveAttribute("data-overflow", "true");
  await expect(scene.locator("[data-block=pending]")).toHaveAttribute("data-value", "21");
  // step 4: a new block elsewhere
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("block-fresh")).toHaveAttribute("data-capacity", "6");
  await expect(page.getByTestId("block-fresh")).toHaveAttribute("data-base", "200");
  await expect(page.getByTestId("base-tag")).toContainText("@100");
  // step 5: copies, one per item, with the synced code line
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("copies")).toHaveText("3");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("copy-chip")).toBeAttached({ timeout: 4000 });
  await expect(page.locator(".code-block .line.is-active")).toContainText("bigger[k] = a[k]");
  await page.getByTestId("run-toggle").click();
  // step 6: the list now points at the new block, then 21 is written
  await page.getByTestId("timeline-node-6").click();
  await expect(scene).toHaveAttribute("data-live", "fresh");
  await expect(page.getByTestId("base-tag")).toContainText("@200");
  await expect(page.getByTestId("old-chip")).toContainText("αφέθηκε");
  await expect(scene.locator("[data-block=fresh][data-index='3']")).toHaveAttribute(
    "data-value",
    "21",
  );
  // step 7: cheap again, full at 6
  await page.getByTestId("timeline-node-7").click();
  await expect(page.getByTestId("size-cap")).toHaveText("6 / 6");
  await expect(page.getByTestId("appends")).toHaveText("6");
  // step 8: amortized — doubling vs +1
  await page.getByTestId("timeline-node-8").click();
  const terrace = page.getByTestId("cost-terrace");
  await expect(terrace).toHaveAttribute("data-total", "37");
  await expect(page.getByTestId("avg-double")).toHaveText("2.31");
  await page.getByTestId("growth-plus1").click();
  await expect(terrace).toHaveAttribute("data-total", "133");
  await page.getByTestId("n-inc").click();
  await expect(terrace).toHaveAttribute("data-columns", "17");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("dynamic arrays: lab grows on demand and tabs load", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/dynamic-arrays/playground/");
  const lab = page.getByTestId("dynamic-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("size 0 / capacity 2");
  await lab.getByTestId("lab-append").click();
  await lab.getByTestId("lab-append").click();
  await lab.getByTestId("lab-append").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("size 3 / capacity 4");
  await expect(lab.getByTestId("lab-stats")).toContainText("2 αντιγραφές σε 1 grows");
  await lab.getByRole("radio", { name: "+1" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("size 0");
  await lab.getByTestId("lab-append5").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("size 5 / capacity 5");
  await page.getByTestId("tab-theory").click();
  await expect(
    page.getByRole("heading", { name: "Γιατί διπλάσιο: η amortized ανάλυση" }),
  ).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("dynamic arrays: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/dynamic-arrays/#step-6");
  await expect(page.getByTestId("grow-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("two pointers: looks, pair grid, targets, reversal and dedupe stay in sync", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/two-pointers/#step-2");
  const shelf = page.getByTestId("pointer-shelf");
  await expect(page.getByTestId("ptr-left")).toHaveText("left = 0");
  await expect(page.getByTestId("ptr-right")).toHaveText("right = 6");
  await expect(page.getByTestId("sum-chip")).toContainText("1 + 15 = 16");
  // step 3: 15 is out for good, a whole column of the pair grid is gone
  await page.keyboard.press("ArrowRight");
  await expect(shelf.locator("[data-role=out]")).toHaveCount(1);
  await expect(page.getByTestId("pair-mini")).toHaveAttribute("data-alive", "15");
  await expect(page.locator(".code-block .line.is-active")).toContainText("left++");
  // step 5: found, then a target with no pair
  await page.getByTestId("timeline-node-5").click();
  await expect(page.getByTestId("sum-chip")).toContainText("4 + 10 = 14 ✓");
  await expect(page.locator("[data-counter=looks]")).toContainText("4");
  for (let i = 0; i < 3; i++) await page.getByTestId("target-next").click();
  await expect(page.getByTestId("target-value")).toContainText("26");
  await expect(page.getByTestId("sum-chip")).toContainText("δεν υπάρχει");
  // step 6: the grid of pairs
  await page.getByTestId("timeline-node-6").click();
  await expect(page.getByTestId("pair-grid")).toHaveAttribute("data-alive", "6");
  await expect(page.getByTestId("pair-grid").locator("[data-status=hit]")).toHaveCount(1);
  // step 7: reversal
  await page.getByTestId("timeline-node-7").click();
  await expect(shelf.locator("[data-index='0']")).toHaveAttribute("data-value", "15");
  await expect(page.locator("[data-counter=swaps]")).toContainText("3");
  // step 8: dedupe with a run
  await page.getByTestId("timeline-node-8").click();
  await expect(page.getByTestId("boundary-chip")).toContainText("μοναδικά: 6");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("ptr-read")).toBeAttached();
  await page.getByTestId("run-toggle").click();
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("two pointers: lab with custom input and tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/two-pointers/playground/");
  const lab = page.getByTestId("tp-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("θέσεις 1 και 7");
  await lab.getByLabel("Είσοδος").fill("9, 1, 7, 3");
  await lab.getByLabel("Στόχος").fill("10");
  await lab.getByTestId("tp-apply").click();
  await expect(lab.getByLabel("Είσοδος")).toHaveValue("1, 3, 7, 9");
  await expect(lab.getByTestId("lab-stats")).toContainText("θέσεις 0 και 3");
  await lab.getByRole("tab", { name: "Διπλότυπα" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("4 μοναδικά");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί είναι σωστό" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("two pointers: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/two-pointers/#step-4");
  await expect(page.getByTestId("pointer-shelf")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("sliding window: build, slide, best, k and variable window stay in sync", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/sliding-window/#step-2");
  const shelf = page.getByTestId("window-shelf");
  await expect(shelf).toHaveAttribute("data-window", "0-2");
  await expect(page.getByTestId("window-chip")).toContainText("sum = 13");
  // step 3: slide — one leaves, one enters
  await page.keyboard.press("ArrowRight");
  await expect(shelf).toHaveAttribute("data-window", "1-3");
  await expect(page.getByTestId("window-chip")).toContainText("13 − 4 + 1 = 10");
  await expect(shelf.locator("[data-role=over]")).toHaveAttribute("data-index", "0");
  await expect(page.locator(".code-block .line.is-active")).toContainText("a[right - k]");
  // step 5: to the end, best 17
  await page.getByTestId("timeline-node-5").click();
  await expect(page.locator("[data-counter=best]")).toContainText("17");
  await expect(page.getByTestId("sums").locator("[data-sum]")).toHaveCount(5);
  // step 6: k changes the work
  await page.getByTestId("timeline-node-6").click();
  await page.getByTestId("k-next").click();
  await expect(page.getByTestId("k-value")).toHaveText("k = 4");
  await expect(page.locator("[data-counter=ops]")).toContainText("10");
  await expect(page.locator("[data-counter=naive]")).toContainText("16");
  // step 7: variable window
  await page.getByTestId("timeline-node-7").click();
  await expect(page.locator("[data-counter=best]")).toContainText("3");
  await page.getByTestId("text-next").click();
  await expect(page.getByTestId("text-value")).toContainText("pwwkew");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("ptr-left")).toBeAttached();
  await page.getByTestId("run-toggle").click();
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("sliding window: lab with numbers and text, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/sliding-window/playground/");
  const lab = page.getByTestId("sw-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("καλύτερο 19");
  await lab.getByLabel("Είσοδος").fill("1, 2, 3, 4, 5");
  await lab.getByLabel("Πλάτος k").fill("2");
  await lab.getByTestId("sw-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("καλύτερο 9");
  await lab.getByRole("tab", { name: "Χωρίς επανάληψη" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("μέγιστο μήκος 4");
  await lab.getByLabel("Κείμενο").fill("abba");
  await lab.getByTestId("sw-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("μέγιστο μήκος 2");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Μεταβλητό παράθυρο" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("sliding window: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/sliding-window/#step-3");
  await expect(page.getByTestId("window-shelf")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("prefix sums: naive, build, queries, update and count-k stay in sync", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/prefix-sums/#step-1");
  const scene = page.getByTestId("prefix-scene");
  await expect(page.getByTestId("formula-chip")).toContainText("1 + 4 + 1 + 5 = 11");
  // step 2: build — run fills the staircase
  await page.keyboard.press("ArrowRight");
  await expect(scene).toHaveAttribute("data-totals", "3,4,8,9,14,23");
  await page.getByTestId("run-toggle").click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("total[k - 1]");
  await page.getByTestId("run-toggle").click();
  // step 3: one subtraction
  await page.getByTestId("timeline-node-3").click();
  await expect(page.getByTestId("formula-chip")).toContainText("14 − 3 = 11");
  await expect(page.getByTestId("with-totals")).toContainText("14 − 3 = 11");
  // step 4: any stretch via i/j
  await page.getByTestId("timeline-node-4").click();
  await expect(page.getByTestId("formula-chip")).toContainText("23 − 8 = 15");
  await page.getByTestId("i-prev").click();
  await expect(page.getByTestId("i-value")).toHaveText("i = 2");
  await expect(page.getByTestId("formula-chip")).toContainText("23 − 4 = 19");
  // step 5: from the start — the sentinel 0
  await page.getByTestId("timeline-node-5").click();
  await expect(page.getByTestId("formula-chip")).toContainText("total[3] − 0 = 9");
  // step 6: update repairs the totals after it
  await page.getByTestId("timeline-node-6").click();
  await expect(scene).toHaveAttribute("data-totals", "3,4,10,11,16,25");
  await expect(page.locator("[data-counter=fixes]")).toContainText("4");
  // step 7: count stretches with sum k
  await page.getByTestId("timeline-node-7").click();
  await expect(page.locator("[data-counter=found]")).toContainText("3");
  await page.getByTestId("k-next").click();
  await expect(page.getByTestId("k-value")).toHaveText("k = 6");
  await expect(page.locator("[data-counter=found]")).toContainText("2");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("prefix sums: lab queries and count, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/prefix-sums/playground/");
  const lab = page.getByTestId("ps-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("άθροισμα [2, 5] = 19");
  await lab.getByLabel("Είσοδος").fill("1, 1, 1, 1");
  await lab.getByLabel("Αρχή i").fill("0");
  await lab.getByLabel("Τέλος j").fill("3");
  await lab.getByTestId("ps-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("άθροισμα [0, 3] = 4");
  await lab.getByRole("tab", { name: "Πόσα κάνουν k" }).click();
  await lab.getByLabel("Άθροισμα k").fill("2");
  await lab.getByTestId("ps-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("κομμάτια με άθροισμα 2: 3");
  await page.getByTestId("tab-theory").click();
  await expect(
    page.getByRole("heading", { name: "Η περίπτωση i = 0 και ο φρουρός" }),
  ).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("prefix sums: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/prefix-sums/#step-3");
  await expect(page.getByTestId("prefix-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("maximum subarray: Kadane steps, debt drop, all-negative and staircase stay in sync", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/maximum-subarray/#step-2");
  const scene = page.getByTestId("run-scene");
  await expect(page.getByTestId("run-chip")).toContainText("run = 3 · best = 3");
  // step 3: the run goes into debt and is dropped
  await page.keyboard.press("ArrowRight");
  await expect(scene.locator("[data-role=pit]")).toHaveCount(1);
  await expect(page.getByTestId("col-1")).toContainText("−1 → 0");
  await expect(page.locator(".code-block .line.is-active")).toContainText("run = 0");
  // step 5: a dip worth keeping, then a new best
  await page.getByTestId("timeline-node-5").click();
  await expect(page.getByTestId("best")).toHaveText("7");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("run")).toBeAttached();
  await page.getByTestId("run-toggle").click();
  // step 6: one pass — best stretch 5, −2, 4
  await page.getByTestId("timeline-node-6").click();
  await expect(page.getByTestId("run-chip")).toContainText("run = 2 · best = 7");
  await expect(scene.locator("[data-role=found][data-index]")).toHaveCount(3);
  // step 7: all negative
  await page.getByTestId("timeline-node-7").click();
  await expect(page.getByTestId("best")).toHaveText("-1");
  await expect(scene.locator("[data-role=pit]")).toHaveCount(4);
  // step 8: the staircase gives the same answer
  await page.getByTestId("timeline-node-8").click();
  await expect(page.getByTestId("best")).toHaveText("7");
  await expect(page.getByTestId("run-chip")).toContainText("P[2]");
  await expect(page.getByTestId("run-chip")).toContainText("best = 7");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("maximum subarray: lab presets, custom input and tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/maximum-subarray/playground/");
  const lab = page.getByTestId("ms-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("καλύτερο 6");
  await lab.getByRole("button", { name: "Όλα αρνητικά" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("καλύτερο -2");
  await lab.getByLabel("Είσοδος").fill("2, -1, 2, -5, 4");
  await lab.getByTestId("ms-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("καλύτερο 4");
  await lab.getByRole("tab", { name: "Σκάλα" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("μέγιστη άνοδος 4");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Η παγίδα: όλα αρνητικά" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("maximum subarray: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/maximum-subarray/#step-6");
  await expect(page.getByTestId("run-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("merge intervals: sort, stretch, gap, touch, result and rooms stay in sync", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/merge-intervals/#step-1");
  const scene = page.getByTestId("timeline-scene");
  await expect(scene.locator("[data-plank=A]")).toHaveAttribute("data-row", "0");
  // step 2: sorted by start
  await page.keyboard.press("ArrowRight");
  await expect(scene.locator("[data-plank=B]")).toHaveAttribute("data-row", "0");
  await expect(page.locator(".code-block .line.is-active")).toContainText("sort");
  // step 4: overlap stretches the run
  await page.getByTestId("timeline-node-4").click();
  await expect(scene.locator("[data-plank=m0]")).toHaveAttribute("data-span", "1-6");
  await expect(page.getByTestId("sweep-chip")).toContainText("3");
  // step 5: a gap closes the run
  await page.getByTestId("timeline-node-5").click();
  await expect(scene.locator("[data-plank=m0]")).toHaveAttribute("data-role", "found");
  await expect(page.getByTestId("merged-list").locator("[data-span]")).toHaveCount(2);
  // step 6: touching intervals merge
  await page.getByTestId("timeline-node-6").click();
  await expect(scene.locator("[data-plank=m1]")).toHaveAttribute("data-span", "8-12");
  // step 7: result
  await page.getByTestId("timeline-node-7").click();
  await expect(page.getByTestId("merged-list").locator("[data-span]")).toHaveCount(3);
  // step 8: rooms
  await page.getByTestId("timeline-node-8").click();
  await expect(page.getByTestId("rooms-max")).toHaveText("2");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("sweep-line")).toBeAttached();
  await page.getByTestId("run-toggle").click();
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("merge intervals: lab merge and rooms, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/merge-intervals/playground/");
  const lab = page.getByTestId("mi-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("6 διαστήματα → 2 τμήματα");
  await lab.getByLabel("Διαστήματα", { exact: true }).fill("1-2, 2-3, 3-4");
  await lab.getByTestId("mi-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("→ 1 τμήματα: [1, 4]");
  await lab.getByRole("tab", { name: "Αίθουσες" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("αίθουσες που χρειάζονται: 1");
  await lab.getByLabel("Διαστήματα", { exact: true }).fill("9-2");
  await lab.getByTestId("mi-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Τα άκρα: κλειστά ή ημιανοιχτά" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("merge intervals: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/merge-intervals/#step-5");
  await expect(page.getByTestId("timeline-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("pattern matching: compare, mismatch, shift, match, worst case, Rabin–Karp, KMP jump", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/pattern-matching/#step-1");
  const scene = page.getByTestId("match-scene");
  await expect(scene).toHaveAttribute("data-at", "0");
  await expect(scene.locator("[data-slot]")).toHaveCount(3);
  // step 3: the first mismatch at j = 4
  await page.getByTestId("timeline-node-3").click();
  await expect(scene).toHaveAttribute("data-verdict", "miss");
  await expect(page.getByTestId("match-chip")).toContainText("≠");
  await expect(scene.locator('[data-row=pattern][data-index="4"]')).toHaveAttribute(
    "data-role",
    "over",
  );
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("5");
  // step 4: slide by one
  await page.getByTestId("timeline-node-4").click();
  await expect(scene).toHaveAttribute("data-at", "1");
  await expect(page.getByTestId("shift-chip")).toHaveText("+1");
  await expect(page.locator(".code-block .line.is-active")).toContainText("charAt");
  // step 5: found at 2 after 11 comparisons
  await page.getByTestId("timeline-node-5").click();
  await expect(page.getByTestId("found-at")).toContainText("2");
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("11");
  await expect(page.getByTestId("attempt-ladder")).toHaveAttribute("data-rows", "3");
  // step 6: worst case
  await page.getByTestId("timeline-node-6").click();
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("20");
  // step 7: Rabin–Karp
  await page.getByTestId("timeline-node-7").click();
  await expect(page.locator('[data-counter="hashes"]')).toContainText("3");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("match-chip")).toContainText("hash");
  await page.getByTestId("run-toggle").click();
  // step 8: the KMP jump
  await page.getByTestId("timeline-node-8").click();
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("8");
  await expect(page.getByTestId("shift-chip")).toHaveText("άλμα +2");
  await expect(scene.locator('[data-slot="1"]')).toHaveAttribute("data-tried", "");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("pattern matching: lab with three methods, false alarm, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/pattern-matching/playground/");
  const lab = page.getByTestId("pm-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("θέση 9 · naive 27 συγκρίσεις");
  await lab.getByLabel("Κείμενο", { exact: true }).fill("babak");
  await lab.getByLabel("Μοτίβο", { exact: true }).fill("ak");
  await lab.getByTestId("pm-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("θέση 3");
  await lab.getByRole("tab", { name: "Rabin–Karp" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("Rabin–Karp 4 hash");
  await lab.getByLabel("Μοτίβο", { exact: true }).fill("abcdefghi");
  await lab.getByTestId("pm-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Rabin–Karp: κυλιόμενο hash" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("pattern matching: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/pattern-matching/#step-3");
  await expect(page.getByTestId("match-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("kmp: miss, fallback with known prefix, chain of fallbacks, table build, linear cost", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/kmp/#step-2");
  const scene = page.getByTestId("match-scene");
  await expect(scene).toHaveAttribute("data-verdict", "miss");
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("5");
  // step 3: jump +2 with two known letters, lps[3] highlighted
  await page.getByTestId("timeline-node-3").click();
  await expect(scene).toHaveAttribute("data-at", "2");
  await expect(page.getByTestId("shift-chip")).toHaveText("άλμα +2");
  await expect(page.getByTestId("known-chip")).toContainText("2");
  await expect(page.getByTestId("lps-table").locator("[data-active=true]")).toHaveAttribute(
    "data-cell",
    "3",
  );
  await expect(page.locator(".code-block .line.is-active")).toContainText("lps[j - 1]");
  // step 5: chain of fallbacks ends at 5
  await page.getByTestId("timeline-node-5").click();
  await expect(scene).toHaveAttribute("data-at", "5");
  await expect(scene.locator('[data-slot="3"]')).toHaveAttribute("data-tried", "");
  // step 6: found with 13 (naive 18)
  await page.getByTestId("timeline-node-6").click();
  await expect(page.getByTestId("found-at")).toContainText("5");
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("13");
  await expect(page.getByTestId("naive-count")).toContainText("18");
  // step 7: the table is built under the letters
  await page.getByTestId("timeline-node-7").click();
  await expect(page.getByTestId("lps-tile-3")).toHaveAttribute("data-value", "2");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("lps-tile-4")).toHaveAttribute("data-value", "");
  await page.getByTestId("run-toggle").click();
  // step 8: worst case of the naive search
  await page.getByTestId("timeline-node-8").click();
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("12");
  await expect(page.getByTestId("naive-count")).toContainText("20");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("kmp: lab table and search, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/kmp/playground/");
  const lab = page.getByTestId("kmp-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("lps = [0, 1, 0, 1, 2, 2, 3]");
  await lab.getByLabel("Μοτίβο", { exact: true }).fill("abababac");
  await lab.getByLabel("Κείμενο", { exact: true }).fill("abababababac");
  await lab.getByTestId("kmp-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("lps = [0, 0, 1, 2, 3, 4, 5, 0]");
  await lab.getByRole("tab", { name: "Αναζήτηση" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("βρέθηκε στη θέση 4");
  await expect(lab.getByTestId("attempt-ladder")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί O(n + m)" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("kmp: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/kmp/#step-7");
  await expect(page.getByTestId("match-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("matrices: access, memory strip, row vs column walk, neighbours, edges, rotation", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/matrices/#step-2");
  const scene = page.getByTestId("grid-scene");
  await expect(scene.getByTestId("cell-1-3")).toHaveAttribute("data-role", "compare");
  await expect(page.getByTestId("cell-chip")).toContainText("m[1][3] = 6");
  // step 3: the memory strip and the link
  await page.getByTestId("timeline-node-3").click();
  await expect(scene.getByTestId("mem-8")).toHaveAttribute("data-role", "compare");
  await expect(page.getByTestId("flat-index")).toContainText("8 · @232");
  await expect(page.getByTestId("mem-link")).toBeAttached();
  // step 4 / 5: walks with cache loads
  await page.getByTestId("timeline-node-4").click();
  await expect(page.locator('[data-counter="loads"]')).toContainText("4");
  await page.getByTestId("timeline-node-5").click();
  await expect(page.locator('[data-counter="loads"]')).toContainText("15");
  await page.getByTestId("run-toggle").click();
  await expect(page.getByTestId("stride-arc")).toBeAttached();
  await page.getByTestId("run-toggle").click();
  // step 7: two probes fall outside
  await page.getByTestId("timeline-node-7").click();
  await expect(page.getByTestId("probe-list")).toContainText("✗ πάνω: (-1, 4)");
  await expect(scene.locator("[data-ghost]")).toHaveCount(2);
  // step 8: rotation 3×5 → 5×3
  await page.getByTestId("timeline-node-8").click();
  await expect(scene).toHaveAttribute("data-dims", "5x3");
  await expect(page.getByTestId("mini-matrix")).toHaveAttribute("data-dims", "5x3");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("matrices: lab sizes, walks and validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/matrices/playground/");
  const lab = page.getByTestId("mx-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("ανά γραμμή 6, ανά στήλη 24");
  await lab.getByLabel("στήλες", { exact: true }).fill("1");
  await lab.getByLabel("Στήλη κελιού", { exact: true }).fill("0");
  await lab.getByTestId("mx-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("ανά γραμμή 1, ανά στήλη 1");
  await lab.getByRole("tab", { name: "Περιστροφή" }).click();
  await expect(lab.getByTestId("lab-grid")).toHaveAttribute("data-dims", "1x4");
  await lab.getByLabel("γραμμές", { exact: true }).fill("9");
  await lab.getByTestId("mx-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Διάσχιση και cache" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("matrices: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/matrices/#step-3");
  await expect(page.getByTestId("grid-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("linked lists: traverse, insert in three writes, bypass delete, push front, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/linked-lists/#step-1");
  const scene = page.getByTestId("list-scene");
  await expect(scene).toHaveAttribute("data-order", "8,15,23,42");
  await expect(page.getByTestId("head-chip")).toContainText("0x24");
  // step 2: two hops to 23
  await page.getByTestId("timeline-node-2").click();
  await expect(page.locator('[data-counter="hops"]')).toContainText("2");
  await expect(scene.getByTestId("node-23")).toHaveAttribute("data-role", "compare");
  // step 3: new node outside the list
  await page.getByTestId("timeline-node-3").click();
  await expect(scene).toHaveAttribute("data-order", "8,15,23,42");
  await expect(page.getByTestId("fresh-chip")).toContainText("εκτός λίστας");
  // step 4: its pointer is written first
  await page.getByTestId("timeline-node-4").click();
  await expect(scene.getByTestId("node-31")).toHaveAttribute("data-next", "0x2C");
  await expect(page.locator(".code-block .line.is-active")).toContainText("node.next");
  // step 5: relinked
  await page.getByTestId("timeline-node-5").click();
  await expect(scene).toHaveAttribute("data-order", "8,15,31,23,42");
  await expect(scene.getByTestId("node-15")).toHaveAttribute("data-next", "0x1C");
  // step 6: 15 bypassed
  await page.getByTestId("timeline-node-6").click();
  await expect(scene).toHaveAttribute("data-order", "8,31,23,42");
  await expect(scene.getByTestId("node-15")).toHaveAttribute("data-role", "over");
  // step 7: push front
  await page.getByTestId("timeline-node-7").click();
  await expect(scene).toHaveAttribute("data-order", "4,8,31,23,42");
  await expect(page.getByTestId("head-chip")).toContainText("0x14");
  // step 8: recap table
  await page.getByTestId("timeline-node-8").click();
  await expect(page.getByTestId("cost-table")).toContainText("O(n)");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("linked lists: lab operations and validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/linked-lists/playground/");
  const lab = page.getByTestId("ll-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("8 → 15 → 31 → 23 → 42 · 2 εγγραφές");
  await lab.getByRole("tab", { name: "push_front" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("31 → 8 → 15 → 23 → 42");
  await lab.getByRole("tab", { name: "get(k)" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("1 άλματα");
  await lab.getByLabel("Τιμές λίστας", { exact: true }).fill("1, 1");
  await lab.getByTestId("ll-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Ο dummy κόμβος" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("linked lists: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/linked-lists/#step-4");
  await expect(page.getByTestId("list-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("doubly linked lists: walk back, hold, two-write remove, push/pop back, four-write insert, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/doubly-linked-lists/#step-1");
  const scene = page.getByTestId("dlist-scene");
  await expect(scene).toHaveAttribute("data-order", "5,18,26,40");
  await expect(page.getByTestId("head-chip")).toContainText("0x2C");
  await expect(page.getByTestId("tail-chip")).toContainText("0x18");
  await expect(scene.getByTestId("dnode-18")).toHaveAttribute("data-prev", "0x2C");
  // step 2: four hops back to null, every node visited
  await page.getByTestId("timeline-node-2").click();
  await expect(page.locator('[data-counter="hops"]')).toContainText("4");
  await expect(scene.getByTestId("dnode-5")).toHaveAttribute("data-role", "found");
  // step 3: holding 18, both neighbours one read away
  await page.getByTestId("timeline-node-3").click();
  await expect(scene.getByTestId("dnode-18")).toHaveAttribute("data-role", "compare");
  await expect(scene.getByTestId("dnode-26")).toHaveAttribute("data-role", "found");
  // step 4: skipped forwards only, readings disagree
  await page.getByTestId("timeline-node-4").click();
  await expect(scene).toHaveAttribute("data-order", "5,26,40");
  await expect(page.getByTestId("readings")).toHaveAttribute("data-ok", "false");
  await expect(page.getByTestId("reading-back")).toContainText("40 ← 26 ← 18 ← 5");
  await expect(page.getByTestId("gone-chip")).toContainText("μόνο προς τα πίσω");
  // step 5: skipped backwards too
  await page.getByTestId("timeline-node-5").click();
  await expect(page.getByTestId("readings")).toHaveAttribute("data-ok", "true");
  await expect(scene.getByTestId("dnode-26")).toHaveAttribute("data-prev", "0x2C");
  await expect(page.getByTestId("gone-chip")).toContainText("κανείς δεν δείχνει εδώ");
  await expect(page.locator(".code-block .line.is-active")).toContainText("node.next.prev");
  // step 6: push back 47
  await page.getByTestId("timeline-node-6").click();
  await expect(scene).toHaveAttribute("data-order", "5,26,40,47");
  await expect(page.getByTestId("tail-chip")).toContainText("0x20");
  // step 7: pop back
  await page.getByTestId("timeline-node-7").click();
  await expect(scene).toHaveAttribute("data-order", "5,26,40");
  await expect(page.getByTestId("tail-value")).toHaveText("0x18");
  // step 8: insert 31 after 26 with four writes; one step before the end it is visible only backwards
  await page.getByTestId("timeline-node-8").click();
  await expect(scene).toHaveAttribute("data-order", "5,26,31,40");
  await expect(scene.getByTestId("dnode-40")).toHaveAttribute("data-prev", "0x10");
  await expect(page.locator('[data-counter="writes"]')).toContainText("4");
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-order", "5,26,40");
  await expect(page.getByTestId("fresh-chip")).toContainText("μόνο προς τα πίσω");
  await expect(page.getByTestId("readings")).toHaveAttribute("data-ok", "false");
  // step 9: recap
  await page.getByTestId("timeline-node-9").click();
  await expect(page.getByTestId("cost-table")).toContainText("αδύνατη");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("doubly linked lists: lab operations and validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/doubly-linked-lists/playground/");
  const lab = page.getByTestId("dll-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("5 ⇄ 26 ⇄ 40 · 2 εγγραφές");
  await lab.getByRole("tab", { name: "insert_after(k)" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("5 ⇄ 18 ⇄ 31 ⇄ 26 ⇄ 40 · 4 εγγραφές");
  await lab.getByRole("tab", { name: "walk_back" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("4 άλματα");
  await lab.getByRole("tab", { name: "pop_back" }).click();
  await lab.getByLabel("Τιμές λίστας", { exact: true }).fill("9");
  await lab.getByTestId("dll-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("μετά: κενή");
  await lab.getByLabel("Τιμές λίστας", { exact: true }).fill("1, 1");
  await lab.getByTestId("dll-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Sentinel κόμβοι" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("doubly linked lists: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/doubly-linked-lists/#step-8");
  await expect(page.getByTestId("dlist-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("fast & slow: middle in one pass, even length, loop, gap shrinking, meeting, loop start, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/fast-slow/#step-1");
  const scene = page.getByTestId("fs-scene");
  await expect(scene).toHaveAttribute("data-slow", "4");
  await expect(scene).toHaveAttribute("data-fast", "4");
  await expect(scene).toHaveAttribute("data-shape", "5,0");
  await expect(page.getByTestId("head-chip")).toContainText("head");
  // step 2: one round, slow 9 and fast 15; the shared first pointer carries both colours
  await page.getByTestId("timeline-node-2").click();
  await expect(scene).toHaveAttribute("data-slow", "9");
  await expect(scene).toHaveAttribute("data-fast", "15");
  await expect(scene.locator('[data-arrow="4"]')).toHaveAttribute("data-trail", "both");
  // step 3: the middle
  await page.getByTestId("timeline-node-3").click();
  await expect(scene).toHaveAttribute("data-slow", "15");
  await expect(page.getByTestId("fast-value")).toHaveText("30");
  await expect(page.locator(".code-block .line.is-active")).toContainText("return slow");
  // step 4: six nodes, fast falls off to null, slow on the second middle
  await page.getByTestId("timeline-node-4").click();
  await expect(scene).toHaveAttribute("data-fast", "null");
  await expect(scene).toHaveAttribute("data-slow", "22");
  // step 5: the bug, drawn as a ring
  await page.getByTestId("timeline-node-5").click();
  await expect(scene).toHaveAttribute("data-shape", "2,4");
  await expect(scene.getByTestId("fnode-37")).toHaveAttribute("data-next", "15");
  await expect(page.getByTestId("shape-text")).toContainText("λ = 4");
  // steps 6–7: the gap inside the loop goes 2 → 1
  await page.getByTestId("timeline-node-6").click();
  await expect(page.getByTestId("gap-badge")).toContainText("2");
  await page.getByTestId("timeline-node-7").click();
  await expect(page.getByTestId("gap-badge")).toContainText("1");
  await expect(scene).toHaveAttribute("data-fast", "15");
  // step 8: they meet on 30
  await page.getByTestId("timeline-node-8").click();
  await expect(scene).toHaveAttribute("data-met", "30");
  await expect(scene.getByTestId("fnode-30")).toHaveAttribute("data-role", "met");
  await expect(page.getByTestId("met-chip")).toContainText("συνάντηση");
  await expect(page.locator(".code-block .line.is-active")).toContainText("return true");
  // step 9: second phase, they meet again at the start of the loop
  await page.getByTestId("timeline-node-9").click();
  await expect(scene).toHaveAttribute("data-entry", "15");
  await expect(page.getByTestId("entry-chip")).toContainText("αρχή κύκλου");
  await expect(page.locator('[data-round="2"]')).toContainText("15");
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-entry", "");
  // step 10: recap
  await page.getByTestId("timeline-node-10").click();
  await expect(page.getByTestId("cost-table")).toContainText("HashSet");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("fast & slow: lab questions and validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/fast-slow/playground/");
  const lab = page.getByTestId("fs-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("συνάντηση στο 24 · 4 γύροι");
  await lab.getByRole("tab", { name: "cycle_start" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("αρχή κύκλου: 16 · 3 άλματα");
  await lab.getByRole("tab", { name: "middle" }).click();
  await expect(lab.getByTestId("middle-note")).toBeVisible();
  await expect(lab.getByTestId("lab-stats")).toContainText("μέσο: 16");
  await lab.getByLabel("Θέση κύκλου", { exact: true }).fill("");
  await lab.getByLabel("Τιμές λίστας", { exact: true }).fill("1, 2, 3, 4");
  await lab.getByTestId("fs-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("μέσο: 3 · 2 γύροι");
  await lab.getByRole("tab", { name: "has_cycle" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("κύκλος: όχι");
  await lab.getByLabel("Θέση κύκλου", { exact: true }).fill("9");
  await lab.getByTestId("fs-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί συναντιούνται" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("fast & slow: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/fast-slow/#step-8");
  await expect(page.getByTestId("fs-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("reversing a list: three cursors, one write per node, new head, the bug, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/reversing-a-list/#step-1");
  const scene = page.getByTestId("rev-scene");
  await expect(scene).toHaveAttribute("data-order", "6,14,23,31");
  await expect(page.getByTestId("head-chip")).toContainText("0x24");
  await expect(scene.getByTestId("rnode-6")).toHaveAttribute("data-next", "0x10");
  // step 2: prev null, cur 6, next 14
  await page.getByTestId("timeline-node-2").click();
  await expect(scene).toHaveAttribute("data-prev", "null");
  await expect(scene).toHaveAttribute("data-cur", "6");
  await expect(scene).toHaveAttribute("data-next", "14");
  // step 3: 6's pointer turned to null; from head only 6
  await page.getByTestId("timeline-node-3").click();
  await expect(scene.getByTestId("rnode-6")).toHaveAttribute("data-next", "null");
  await expect(scene).toHaveAttribute("data-order", "6");
  await expect(page.locator(".code-block .line.is-active")).toContainText("cur.next = prev");
  // step 4: cursors step along
  await page.getByTestId("timeline-node-4").click();
  await expect(scene).toHaveAttribute("data-prev", "6");
  await expect(scene).toHaveAttribute("data-cur", "14");
  // step 5: 14 now points back at 6
  await page.getByTestId("timeline-node-5").click();
  await expect(scene.getByTestId("rnode-14")).toHaveAttribute("data-next", "0x24");
  await expect(page.getByTestId("turned")).toHaveText("14 → 6");
  await expect(page.getByTestId("todo")).toHaveText("23 → 31");
  // step 7: cur off the end
  await page.getByTestId("timeline-node-7").click();
  await expect(scene).toHaveAttribute("data-cur", "null");
  await expect(scene).toHaveAttribute("data-prev", "31");
  // step 8: head = prev
  await page.getByTestId("timeline-node-8").click();
  await expect(scene).toHaveAttribute("data-order", "31,23,14,6");
  await expect(page.getByTestId("head-chip")).toContainText("0x18");
  await expect(page.locator('[data-counter="writes"]')).toContainText("5");
  // step 9: the bug loses three nodes
  await page.getByTestId("timeline-node-9").click();
  await expect(scene).toHaveAttribute("data-order", "6");
  await expect(page.getByTestId("lost")).toHaveText("14, 23, 31");
  await expect(page.getByTestId("lost-chip")).toContainText("κανείς");
  // step 10: recap
  await page.getByTestId("timeline-node-10").click();
  await expect(page.getByTestId("cost-table")).toContainText("αναδρομή");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("reversing a list: lab operations and validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/reversing-a-list/playground/");
  const lab = page.getByTestId("rev-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("2 → 17 → 13 → 9 → 5 → 21 · 5 εγγραφές");
  await lab.getByRole("tab", { name: "reverse", exact: true }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("21 → 17 → 13 → 9 → 5 → 2 · 7 εγγραφές");
  await lab.getByRole("tab", { name: "χωρίς next ✗" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("μετά: 2 ·");
  await lab.getByRole("tab", { name: "reverse(l, r)" }).click();
  await lab.getByLabel("Θέση l", { exact: true }).fill("3");
  await lab.getByLabel("Θέση r", { exact: true }).fill("1");
  await lab.getByTestId("rev-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Αναδρομική εκδοχή" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("reversing a list: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/reversing-a-list/#step-6");
  await expect(page.getByTestId("rev-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("merging sorted lists: dummy, compare and splice, pointer already in line, rest in one write, result", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/merge-sorted-lists/#step-1");
  const scene = page.getByTestId("merge-scene");
  await expect(scene).toHaveAttribute("data-merged", "");
  await expect(scene.getByTestId("mnode-2-a")).toHaveAttribute("data-lane", "a");
  // step 2: dummy and tail
  await page.getByTestId("timeline-node-2").click();
  await expect(scene).toHaveAttribute("data-tail", "dummy");
  await expect(page.getByTestId("tail-chip")).toContainText("tail");
  // step 3: 2 spliced in from A
  await page.getByTestId("timeline-node-3").click();
  await expect(scene.getByTestId("mnode-2-a")).toHaveAttribute("data-lane", "r");
  await expect(scene).toHaveAttribute("data-a", "7");
  await expect(scene).toHaveAttribute("data-tail", "2");
  // step 4: 4 from B, 2 now points at 4
  await page.getByTestId("timeline-node-4").click();
  await expect(scene.getByTestId("mnode-4-b")).toHaveAttribute("data-lane", "r");
  await expect(page.getByTestId("merged-so-far")).toContainText("2 → 4 → 5 → 11");
  // step 5: 5 needs no rewiring; one move back shows the kept write
  await page.getByTestId("timeline-node-5").click();
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(scene.locator('[data-link="4"]')).toHaveAttribute("data-write", "kept");
  await expect(page.locator('[data-counter="kept"]')).toContainText("1");
  // step 7: the rest of A in one write
  await page.getByTestId("timeline-node-7").click();
  await expect(scene).toHaveAttribute("data-b", "null");
  await expect(scene.getByTestId("mnode-14-a")).toHaveAttribute("data-lane", "r");
  await expect(page.locator(".code-block .line.is-active")).toContainText("tail.next");
  // step 8: the result
  await page.getByTestId("timeline-node-8").click();
  await expect(scene).toHaveAttribute("data-merged", "2,4,5,7,9,11,14");
  await expect(page.getByTestId("head-chip")).toContainText("0x30");
  await expect(page.locator('[data-counter="comparisons"]')).toContainText("6");
  await expect(page.locator('[data-counter="writes"]')).toContainText("5");
  // step 9: recap
  await page.getByTestId("timeline-node-9").click();
  await expect(page.getByTestId("cost-table")).toContainText("καμία");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("merging sorted lists: lab with ties and empty lists, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/merge-sorted-lists/playground/");
  const lab = page.getByTestId("merge-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("1 → 2 → 3 → 3 → 3 → 8 → 9");
  await expect(lab.getByTestId("lab-merge")).toHaveAttribute("data-merged", "1,2,3,3,3,8,9");
  await lab.getByLabel("Λίστα A", { exact: true }).fill("1, 2, 3");
  await lab.getByLabel("Λίστα B", { exact: true }).fill("4, 5, 6");
  await lab.getByTestId("merge-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("3 συγκρίσεις · 2 δείκτες άλλαξαν");
  await lab.getByLabel("Λίστα B", { exact: true }).fill("");
  await lab.getByTestId("merge-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("1 → 2 → 3 · 0 συγκρίσεις");
  await lab.getByLabel("Λίστα A", { exact: true }).fill("5, 1");
  await lab.getByTestId("merge-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Ο dummy κόμβος" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("merging sorted lists: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/merge-sorted-lists/#step-6");
  await expect(page.getByTestId("merge-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("lru cache: lookup in the map, unhook, to the front, evict, miss, update, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/lru-cache/#step-1");
  const scene = page.getByTestId("lru-scene");
  await expect(scene).toHaveAttribute("data-order", "R,M,K");
  await expect(scene.getByTestId("sentinel-HEAD")).toBeAttached();
  // step 2: map hit for K
  await page.getByTestId("timeline-node-2").click();
  await expect(scene).toHaveAttribute("data-ask", "K:hit");
  await expect(scene.getByTestId("lnode-K")).toHaveAttribute("data-role", "compare");
  // step 3: K unhooked
  await page.getByTestId("timeline-node-3").click();
  await expect(scene).toHaveAttribute("data-order", "R,M");
  await expect(page.getByTestId("outside-chip")).toContainText("βγήκε");
  // step 4: K at the front, get returns 1, 6 pointer writes
  await page.getByTestId("timeline-node-4").click();
  await expect(scene).toHaveAttribute("data-order", "K,R,M");
  await expect(page.getByTestId("result")).toHaveText("1");
  await expect(page.locator('[data-counter="writes"]')).toContainText("6");
  // step 5: put X evicts M
  await page.getByTestId("timeline-node-5").click();
  await expect(page.getByTestId("gone-chip")).toContainText("εκδιώχθηκε");
  await expect(scene).toHaveAttribute("data-map", "K,R");
  await expect(page.locator(".code-block .line.is-active")).toContainText("map.remove");
  // step 6: X at the front
  await page.getByTestId("timeline-node-6").click();
  await expect(scene).toHaveAttribute("data-order", "X,K,R");
  await expect(page.getByTestId("size")).toHaveText("3 από 3");
  // step 7: miss
  await page.getByTestId("timeline-node-7").click();
  await expect(scene).toHaveAttribute("data-ask", "M:miss");
  await expect(page.getByTestId("miss-chip")).toContainText("δεν υπάρχει");
  await expect(page.getByTestId("result")).toHaveText("-1");
  // step 8: update R
  await page.getByTestId("timeline-node-8").click();
  await expect(scene).toHaveAttribute("data-order", "R,X,K");
  await expect(scene.getByTestId("lnode-R")).toHaveAttribute("data-val", "9");
  await expect(page.locator(".code-block .line.is-active")).toContainText("addFront");
  // step 9: recap
  await page.getByTestId("timeline-node-9").click();
  await expect(page.getByTestId("cost-table")).toContainText("και τα δύο");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("lru cache: lab script and validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/lru-cache/playground/");
  const lab = page.getByTestId("lru-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText(
    "τελικά: A, C · get: A→1, B→-1, A→1 · εκδιώξεις: 1",
  );
  await lab.getByLabel("Πράξεις", { exact: true }).fill("put A 1; put A 5; get A");
  await lab.getByTestId("lru-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("τελικά: A · get: A→5 · εκδιώξεις: 0");
  await lab.getByLabel("Χωρητικότητα", { exact: true }).fill("1");
  await lab.getByLabel("Πράξεις", { exact: true }).fill("put A 1; put B 2; get A");
  await lab.getByTestId("lru-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("get: A→-1 · εκδιώξεις: 1");
  await lab.getByLabel("Πράξεις", { exact: true }).fill("del A");
  await lab.getByTestId("lru-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί δύο δομές" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("lru cache: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/lru-cache/#step-5");
  await expect(page.getByTestId("lru-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("stacks: push, peek, pop in reverse order, empty error, array growth, call stack, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/stacks/#step-1");
  const scene = page.getByTestId("stack-scene");
  await expect(scene).toHaveAttribute("data-items", "7,15,22");
  await expect(scene.getByTestId("item-31")).toHaveAttribute("data-where", "in");
  await expect(page.getByTestId("top-chip")).toContainText("[2]");
  // step 2: push 31
  await page.getByTestId("timeline-node-2").click();
  await expect(scene).toHaveAttribute("data-items", "7,15,22,31");
  await expect(scene.getByTestId("item-31")).toHaveAttribute("data-where", "stack");
  await expect(page.locator(".code-block .line.is-active")).toContainText("data[size++]");
  // step 3: peek
  await page.getByTestId("timeline-node-3").click();
  await expect(page.getByTestId("top-chip")).toContainText("peek() → 31");
  await expect(scene).toHaveAttribute("data-items", "7,15,22,31");
  // steps 4–5: pops come out in reverse
  await page.getByTestId("timeline-node-4").click();
  await expect(scene).toHaveAttribute("data-out", "31");
  await page.getByTestId("timeline-node-5").click();
  await expect(scene).toHaveAttribute("data-out", "31,22");
  await expect(page.getByTestId("popped")).toHaveText("31, 22");
  // step 6: empty, then an error
  await page.getByTestId("timeline-node-6").click();
  await expect(scene).toHaveAttribute("data-items", "");
  await expect(page.getByTestId("error-chip")).toContainText("άδεια στοίβα");
  // step 7: the array doubles
  await page.getByTestId("timeline-node-7").click();
  await expect(scene).toHaveAttribute("data-cap", "8");
  await expect(page.locator('[data-counter="copies"]')).toContainText("4");
  // step 8: call stack
  await page.getByTestId("timeline-node-8").click();
  await expect(scene).toHaveAttribute("data-items", "main(),render()");
  await expect(scene).toHaveAttribute("data-out", "draw()");
  // step 9: recap
  await page.getByTestId("timeline-node-9").click();
  await expect(page.getByTestId("cost-table")).toContainText("ArrayDeque");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("stacks: lab script, growth and errors, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/stacks/playground/");
  const lab = page.getByTestId("stack-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("τελικά: 4, 9 · βγήκαν: 2, 1, 6");
  await expect(lab.getByTestId("lab-stats")).toContainText("μεγαλώσεις: 1 · σφάλματα: 0");
  await lab.getByLabel("Αρχικό μέγεθος πίνακα", { exact: true }).fill("1");
  await lab
    .getByLabel("Πράξεις", { exact: true })
    .fill("push 1; push 2; push 3; pop; pop; pop; pop");
  await lab.getByTestId("stack-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText(
    "βγήκαν: 3, 2, 1 · μεγαλώσεις: 2 · σφάλματα: 1",
  );
  await lab.getByLabel("Πράξεις", { exact: true }).fill("shift");
  await lab.getByTestId("stack-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Υλοποίηση πάνω σε πίνακα" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("stacks: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/stacks/#step-7");
  await expect(page.getByTestId("stack-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("balanced-brackets: push, match, empty at the end, three failures, real code, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/balanced-brackets/#step-1");
  const scene = page.getByTestId("bb-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-text", "{[()]()}");
  await expect(scene).toHaveAttribute("data-stack", "");
  await go(3);
  await expect(scene).toHaveAttribute("data-stack", "{[(");
  await expect(page.getByTestId("owed")).toHaveText(") ] }");
  await expect(page.locator(".code-block .line.is-active")).toContainText("open.push");
  // step 4: the closer asks the top, then the pair closes
  await go(4);
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(page.getByTestId("check-chip")).toContainText("ταιριάζουν");
  await expect(page.getByTestId("char-2")).toHaveAttribute("data-role", "compare");
  await page.getByRole("button", { name: "Επόμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-pairs", "2-3");
  await expect(page.getByTestId("char-2")).toHaveAttribute("data-where", "text");
  await go(6);
  await expect(scene).toHaveAttribute("data-pairs", "2-3,1-4,5-6,0-7");
  await expect(page.getByTestId("verdict-chip")).toContainText("true");
  // the three failures
  await go(7);
  await expect(scene).toHaveAttribute("data-verdict", "wrong");
  await expect(page.getByTestId("check-chip")).toContainText("δεν ταιριάζουν");
  await expect(page.getByTestId("counts")).toContainText("Λάθος συμπέρασμα");
  await go(8);
  await expect(page.getByTestId("verdict-chip")).toContainText("τίποτα να κλείσει");
  await go(9);
  await expect(scene).toHaveAttribute("data-verdict", "left");
  await expect(page.getByTestId("top-chip")).toContainText("δεν έκλεισε");
  await go(10);
  await expect(scene).toHaveAttribute("data-pairs", "3-5,1-6");
  await go(11);
  await expect(scene).toHaveAttribute("data-stack", "((((");
  await expect(page.getByTestId("cost-table")).toContainText("O(n)");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("balanced-brackets: lab text, presets, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/balanced-brackets/playground/");
  const lab = page.getByTestId("bb-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText(
    "αποτέλεσμα: false · διαβάστηκαν 6 από 8",
  );
  await lab.getByLabel("Κείμενο", { exact: true }).fill("a[b(c)]");
  await lab.getByTestId("bb-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("αποτέλεσμα: true");
  await lab.getByRole("button", { name: "((", exact: true }).click();
  await expect(lab.getByTestId("lab-message")).toContainText("έμειναν 2 ανοιχτές");
  await lab.getByLabel("Κείμενο", { exact: true }).fill("abc");
  await lab.getByTestId("bb-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί στοίβα" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("balanced-brackets: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/balanced-brackets/#step-5");
  await expect(page.getByTestId("bb-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("queues: enqueue, peek, dequeue in arrival order, empty error, array shifts, jobs, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/queues/#step-1");
  const scene = page.getByTestId("queue-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-items", "10,20,30");
  await expect(scene).toHaveAttribute("data-input", "40");
  // step 2: first the link, then the rear pointer
  await go(2);
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-items", "10,20,30,40");
  await expect(scene).toHaveAttribute("data-rear", "30");
  await expect(page.locator(".code-block .line.is-active")).toContainText("rear.next = node");
  await page.getByRole("button", { name: "Επόμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-rear", "40");
  await go(3);
  await expect(page.getByTestId("front-chip")).toContainText("front → 10");
  await go(4);
  await expect(scene).toHaveAttribute("data-out", "10");
  await expect(scene).toHaveAttribute("data-front", "20");
  await expect(page.getByTestId("qitem-20")).toHaveAttribute("data-col", "1");
  await go(5);
  await expect(page.getByTestId("panel-out")).toHaveText("1020");
  await expect(page.getByTestId("order-compare")).toContainText("40, 30, 20, 10");
  await go(6);
  await expect(page.getByTestId("error-chip")).toContainText("άδεια ουρά");
  await expect(page.getByTestId("rear-value")).toHaveText("null");
  await go(7);
  await expect(scene).toHaveAttribute("data-kind", "array");
  await expect(page.locator('[data-counter="moves"]')).toContainText("3");
  await expect(page.getByTestId("qitem-20")).toHaveAttribute("data-col", "0");
  await expect(page.getByTestId("cost-compare")).toContainText("999");
  await go(8);
  await expect(scene).toHaveAttribute("data-out", "doc,img");
  await expect(scene).toHaveAttribute("data-items", "pdf,zip");
  await go(9);
  await expect(page.getByTestId("cost-table")).toContainText("ArrayDeque");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("queues: lab script, errors, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/queues/playground/");
  const lab = page.getByTestId("queue-lab");
  await expect(lab.getByTestId("lab-queue")).toHaveAttribute("data-out", "4,9,2");
  await expect(lab.getByTestId("lab-stats")).toContainText("6 μετακινήσεις");
  await lab.getByLabel("Πράξεις", { exact: true }).fill("offer 1; poll; poll; offer 2");
  await lab.getByTestId("queue-apply").click();
  await expect(lab.getByTestId("lab-stats")).toContainText("σφάλματα: 1");
  await expect(lab.getByTestId("lab-queue")).toHaveAttribute("data-items", "2");
  await lab.getByLabel("Πράξεις", { exact: true }).fill("push 3");
  await lab.getByTestId("queue-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Υλοποίηση με κόμβους" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("queues: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/queues/#step-5");
  await expect(page.getByTestId("queue-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("circular buffer: write at tail, read at head, wrap, reuse, full vs empty, overwrite, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/circular-buffer/#step-1");
  const scene = page.getByTestId("ring-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-size", "0");
  await go(2);
  await expect(scene).toHaveAttribute("data-queue", "11,22,33,44");
  await expect(scene).toHaveAttribute("data-tail", "4");
  await go(3);
  await expect(scene).toHaveAttribute("data-head", "2");
  await expect(page.getByTestId("ring-0")).toHaveAttribute("data-role", "stale");
  // step 4: one ordinary tick on the ring, a jump in memory
  await go(4);
  await expect(scene).toHaveAttribute("data-tail", "0");
  await expect(page.getByTestId("wrap-jump")).toBeVisible();
  await expect(page.getByTestId("run-message")).toContainText("(5 + 1) mod 6 = 0");
  await expect(page.locator(".code-block .line.is-active")).toContainText("% data.length");
  await go(5);
  await expect(scene).toHaveAttribute("data-memory", "77,22,33,44,55,66");
  await expect(scene).toHaveAttribute("data-queue", "33,44,55,66,77");
  await expect(page.getByTestId("formula-table")).toContainText("(2 + i) mod 6");
  // steps 6–7: same pointers, different size
  await go(6);
  await expect(page.getByTestId("error-chip")).toContainText("γεμάτος");
  await expect(scene).toHaveAttribute("data-head", "2");
  await expect(scene).toHaveAttribute("data-tail", "2");
  await go(7);
  await expect(scene).toHaveAttribute("data-head", "2");
  await expect(scene).toHaveAttribute("data-tail", "2");
  await expect(page.getByTestId("size-value")).toHaveText("0");
  await expect(page.getByTestId("full-vs-empty")).toBeVisible();
  await go(8);
  await expect(scene).toHaveAttribute("data-queue", "44,55,66,77,88,99");
  await expect(page.getByTestId("lost-chip")).toContainText("33");
  await go(9);
  await expect(page.getByTestId("cost-table")).toContainText("κυκλικός");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("circular buffer: lab capacity and script, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/circular-buffer/playground/");
  const lab = page.getByTestId("ring-lab");
  await expect(lab.getByTestId("lab-ring")).toHaveAttribute("data-queue", "5,6,8");
  await expect(lab.getByTestId("lab-stats")).toContainText("χάθηκαν: 3 · σφάλματα: 1");
  await lab.getByLabel("Χωρητικότητα", { exact: true }).fill("3");
  await lab.getByLabel("Πράξεις", { exact: true }).fill("put 1; put 2; put 3; put 4; put 5");
  await lab.getByTestId("ring-apply").click();
  await expect(lab.getByTestId("lab-ring")).toHaveAttribute("data-memory", "4,5,3");
  await expect(lab.getByTestId("lab-ring")).toHaveAttribute("data-queue", "3,4,5");
  await lab.getByLabel("Χωρητικότητα", { exact: true }).fill("20");
  await lab.getByTestId("ring-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Άδειος ή γεμάτος;" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("circular buffer: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/circular-buffer/#step-5");
  await expect(page.getByTestId("ring-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("deques: four operations, stack and queue, ring stepping back, palindromes, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/deques/#step-1");
  const scene = page.getByTestId("deque-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-items", "20,30,40");
  await go(2);
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-gate", "last:50");
  await page.getByRole("button", { name: "Επόμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-items", "20,30,40,50");
  await go(3);
  await expect(scene).toHaveAttribute("data-items", "10,20,30,40,50");
  await expect(page.locator(".code-block .line.is-active")).toContainText("data[head] = x");
  await go(4);
  await expect(scene).toHaveAttribute("data-out-first", "10");
  await go(5);
  await expect(scene).toHaveAttribute("data-out-last", "50");
  await go(6);
  await expect(scene).toHaveAttribute("data-out-last", "3");
  await expect(scene).toHaveAttribute("data-out-first", "1");
  await expect(page.getByTestId("combos")).toContainText("ουρά");
  // step 7: the same deque as a circular array
  await go(7);
  const ring = page.getByTestId("ring-scene");
  await expect(ring).toHaveAttribute("data-memory", "20,30,40,50,·,10");
  await expect(ring).toHaveAttribute("data-queue", "10,20,30,40,50");
  await expect(ring).toHaveAttribute("data-head", "5");
  await go(8);
  await expect(page.getByTestId("cmp-chip")).toHaveText("true");
  await expect(scene).toHaveAttribute("data-out-first", "Ρ,Α");
  await go(9);
  await expect(page.getByTestId("cmp-chip")).toHaveText("Α ≠ Ο");
  await expect(scene).toHaveAttribute("data-items", "Λ");
  await expect(page.getByTestId("verdict")).toHaveText("false");
  await go(10);
  await expect(page.getByTestId("cost-table")).toContainText("pollFirst");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("deques: lab script, two views, growth, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/deques/playground/");
  const lab = page.getByTestId("deque-lab");
  await expect(lab.getByTestId("lab-stats")).toContainText("μέσα: 1, 2, 4, 5 · πίνακας: 8 κελιά");
  await lab.getByLabel("Πράξεις", { exact: true }).fill("af 1; af 2; af 3");
  await lab.getByTestId("deque-apply").click();
  await expect(lab.getByTestId("lab-deque")).toHaveAttribute("data-items", "3,2,1");
  await lab.getByRole("button", { name: "κυκλικός πίνακας" }).click();
  await expect(lab.getByTestId("lab-ring")).toHaveAttribute("data-memory", "·,3,2,1");
  await lab.getByLabel("Πράξεις", { exact: true }).fill("push 3");
  await lab.getByTestId("deque-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Υλοποίηση σε κυκλικό πίνακα" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("deques: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/deques/#step-8");
  await expect(page.getByTestId("deque-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("monotonic stack: scan, waiting, invariant, pops with answers, leftovers, days, variants", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/monotonic-stack/#step-1");
  const scene = page.getByTestId("ms-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-answers", "·,·,·,·,·,·,·");
  await go(2);
  await expect(page.locator('[data-counter="cmp"]')).toContainText("12");
  await expect(page.getByTestId("cost-compare")).toContainText("499.500");
  await go(3);
  await expect(scene).toHaveAttribute("data-stack", "6");
  await go(4);
  await expect(scene).toHaveAttribute("data-stack", "6,4,2");
  // step 5: 5 answers 2 and 4, stops at 6
  await go(5);
  await expect(scene).toHaveAttribute("data-stack", "6,5");
  await expect(scene).toHaveAttribute("data-answers", "·,5,5,·,·,·,·");
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(page.getByTestId("compare-chip")).toContainText("6 ≥ 5");
  await expect(page.locator(".code-block .line.is-active")).toContainText("while");
  await go(6);
  await expect(scene).toHaveAttribute("data-stack", "9");
  // a level line has a zero-height box, which Playwright never counts as visible
  await expect(page.locator('[data-sight="0-5"]')).toHaveCount(1);
  await go(7);
  await expect(scene).toHaveAttribute("data-answers", "9,5,5,9,9,—,—");
  await expect(page.getByTestId("bar-6")).toHaveAttribute("data-role", "move");
  await go(8);
  await expect(page.locator('[data-counter="push"]')).toContainText("7");
  await go(9);
  await expect(scene).toHaveAttribute("data-answers", "5,2,1,2,1,0");
  await go(10);
  await expect(page.getByTestId("cost-table")).toContainText("προηγούμενο μικρότερο");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("monotonic stack: lab values, ways, presets, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/monotonic-stack/playground/");
  const lab = page.getByTestId("ms-lab");
  const scene = lab.getByTestId("lab-ms");
  await expect(scene).toHaveAttribute("data-answers", "7,8,6,4,6,8,—,—");
  await lab.getByRole("button", { name: "στοίβα, απόσταση" }).click();
  await expect(scene).toHaveAttribute("data-answers", "1,5,3,1,1,1,0,0");
  await lab.getByRole("button", { name: "φθίνουσα" }).click();
  await expect(lab.getByTestId("lab-stats")).toContainText("με στοίβα: 6 · με σάρωση: 21");
  await lab.getByLabel("Τιμές", { exact: true }).fill("1, x");
  await lab.getByTestId("ms-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί η απάντηση είναι σωστή" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("monotonic stack: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/monotonic-stack/#step-6");
  await expect(page.getByTestId("ms-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("monotonic queue: scan, candidates, beaten from the back, expired at the front, min, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/monotonic-queue/#step-1");
  const scene = page.getByTestId("mq-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-deque", "");
  await go(2);
  await expect(page.locator('[data-counter="cmp"]')).toContainText("10");
  await go(3);
  await expect(scene).toHaveAttribute("data-deque", "4,2");
  await expect(scene).toHaveAttribute("data-window", "0-1");
  await go(4);
  await expect(scene).toHaveAttribute("data-deque", "7");
  await expect(page.getByTestId("answer-chip")).toContainText("max = 7");
  await go(5);
  await expect(scene).toHaveAttribute("data-deque", "7,3,1");
  await expect(scene).toHaveAttribute("data-out", "7,7,7");
  // step 6: 7 leaves because of its age, then 1 because of its value
  await go(6);
  await expect(scene).toHaveAttribute("data-deque", "3,2");
  await expect(scene).toHaveAttribute("data-out", "7,7,7,3");
  for (let i = 0; i < 5; i++) await prev.click();
  await expect(page.getByTestId("expired-chip")).toContainText("έξω από το παράθυρο");
  await expect(page.locator(".code-block .line.is-active")).toContainText("pollFirst");
  await go(7);
  await expect(scene).toHaveAttribute("data-out", "7,7,7,3,6");
  await go(8);
  await expect(page.getByTestId("cost-compare")).toContainText("249.999");
  await go(9);
  await expect(scene).toHaveAttribute("data-out", "2,2,1,1,1");
  await go(10);
  await expect(page.getByTestId("cost-table")).toContainText("O(n log n)");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("monotonic queue: lab values, window size, ways, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/monotonic-queue/playground/");
  const lab = page.getByTestId("mq-lab");
  const scene = lab.getByTestId("lab-mq");
  await expect(scene).toHaveAttribute("data-out", "8,6,6,3,4,7");
  await lab.getByRole("button", { name: "ελάχιστο, deque" }).click();
  await expect(scene).toHaveAttribute("data-out", "5,2,2,1,1,1");
  await lab.getByLabel("Μέγεθος παραθύρου", { exact: true }).fill("8");
  await lab.getByTestId("mq-apply").click();
  await expect(scene).toHaveAttribute("data-out", "1");
  await lab.getByLabel("Μέγεθος παραθύρου", { exact: true }).fill("9");
  await lab.getByTestId("mq-apply").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Δύο έξοδοι, δύο λόγοι" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("monotonic queue: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/monotonic-queue/#step-5");
  await expect(page.getByTestId("mq-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("hash tables: list, hash, bucket, hit, miss, update, spread, clash, recap", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/hash-tables/#step-1");
  const scene = page.getByTestId("ht-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-slots", ",,,,,,,");
  await go(2);
  await expect(scene).toHaveAttribute("data-mode", "list");
  await expect(page.locator('[data-counter="cmp"]')).toContainText("4");
  await go(3);
  await expect(scene).toHaveAttribute("data-hash", "101380");
  await prev.click();
  await prev.click();
  await expect(scene).toHaveAttribute("data-hash", "3267");
  await expect(page.locator(".code-block .line.is-active")).toContainText("31 * h");
  await go(4);
  await expect(scene).toHaveAttribute("data-slots", ",,,,fig,,,");
  await expect(page.getByTestId("mod-chip")).toContainText("101380 mod 8 = 4");
  await go(5);
  await expect(scene).toHaveAttribute("data-slots", "tea,,,,fig,egg,jam,");
  await go(6);
  await expect(page.getByTestId("verdict-chip")).toContainText("egg → 18");
  await expect(page.locator('[data-counter="look"]')).toContainText("1");
  await go(7);
  await expect(page.getByTestId("verdict-chip")).toContainText("fig ≠ ham");
  await go(8);
  await expect(scene).toHaveAttribute("data-slots", "tea,,,,fig,egg,,");
  await expect(page.getByTestId("contents")).toContainText("tea=28");
  await go(9);
  const piles = page.getByTestId("piles-scene");
  await expect(piles).toHaveAttribute("data-fn", "poly");
  for (let i = 0; i < 3; i++) await prev.click();
  await expect(piles).toHaveAttribute("data-piles", "0,0,0,12,12,0,0,0");
  await go(10);
  await expect(page.getByTestId("verdict-chip")).toContainText("σύγκρουση");
  await go(11);
  await expect(page.getByTestId("cost-table")).toContainText("O(log n)");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("hash tables: a deep link opens the code at the active line", async ({ page }) => {
  await page.goto("/learn/hash-tables/#step-3");
  await expect(page.locator(".code-block .line.is-active")).toContainText("return h");
  await page.waitForTimeout(800);
  await expect(page.locator(".code-block .line.is-active")).toBeInViewport();
});

test("hash tables: labs, clash, validation, spread, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/hash-tables/playground/");
  const lab = page.getByTestId("ht-lab");
  const scene = lab.getByTestId("lab-ht");
  await expect(scene).toHaveAttribute("data-slots", "tea,,,,fig,egg,jam,");
  await lab.getByLabel("Κλειδί", { exact: true }).fill("oat");
  await lab.getByTestId("ht-put").click();
  await expect(scene).toHaveAttribute("data-slots", "tea,,oat,,fig,egg,jam,");
  await lab.getByTestId("ht-remove").click();
  await expect(scene).toHaveAttribute("data-slots", "tea,,,,fig,egg,jam,");
  await lab.getByLabel("Κλειδί", { exact: true }).fill("ham");
  await lab.getByTestId("ht-put").click();
  await expect(lab.getByTestId("lab-message")).toContainText("Σύγκρουση");
  await lab.getByLabel("Κλειδί", { exact: true }).fill("δύο λέξεις");
  await lab.getByTestId("ht-get").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  const spread = page.getByTestId("spread-lab");
  await spread.getByRole("button", { name: "πολυώνυμο" }).click();
  await expect(spread.getByTestId("spread-stats")).toContainText("8 σε χρήση, 4 λέξεις");
  await spread.getByLabel("Λέξεις", { exact: true }).fill("μέλι τσάι ρύζι");
  await spread.getByTestId("spread-apply").click();
  await expect(spread.getByTestId("spread-stats")).toContainText("3 λέξεις σε 8 κάδους");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί O(1), και πότε όχι" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("hash tables: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/hash-tables/#step-7");
  await expect(page.getByTestId("ht-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("collision handling: chains, probing, wrap-around, wrong removal, tombstone, load", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/collision-handling/#step-1");
  const scene = page.getByTestId("ch-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(page.getByTestId("verdict-chip")).toContainText("fig ≠ ham");
  await go(2);
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig>ham,egg,,");
  await go(3);
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig>ham>pea,egg,,");
  await expect(page.locator('[data-counter="cmp"]')).toContainText("3");
  await go(4);
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig>pea,egg,,");
  await go(5);
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig,egg,ham,");
  await expect(scene).toHaveAttribute("data-looks", "4,5,6");
  await go(6);
  await expect(page.getByTestId("verdict-chip")).toContainText("pea: δεν υπάρχει");
  await go(7);
  await expect(scene).toHaveAttribute("data-looks", "4,5,6,7,0,1");
  await go(8);
  await expect(page.getByTestId("lost-chip")).toContainText("είναι εδώ");
  await expect(page.locator(".code-block .line.is-active")).toContainText("return null");
  await go(9);
  await expect(scene).toHaveAttribute("data-looks", "6,7,0,1,2");
  await prev.click();
  await expect(scene).toHaveAttribute("data-table", "tea,gin,,,fig,egg,✕,pea");
  await go(10);
  const load = page.getByTestId("load-scene");
  await expect(load).toHaveAttribute("data-probe-max", "29");
  for (let i = 0; i < 3; i++) await prev.click();
  await expect(load).toHaveAttribute("data-probe-max", "3");
  await go(11);
  await expect(page.getByTestId("compare-table")).toContainText("ταφόπλακα");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("collision handling: labs, ways, lost key, validation, load, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/collision-handling/playground/");
  const lab = page.getByTestId("ch-lab");
  const scene = lab.getByTestId("lab-ch");
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig>ham,egg,,");
  await lab.getByRole("button", { name: "όλα στον κάδο 4" }).click();
  await expect(scene).toHaveAttribute("data-table", ",,,,fig>ham>pea>gin>pie,,,");
  await lab.getByRole("button", { name: "probing, λάθος διαγραφή" }).click();
  await expect(scene).toHaveAttribute("data-table", "pie,,,,fig,ham,pea,gin");
  await lab.getByTestId("ch-remove").click();
  await lab.getByLabel("Κλειδί", { exact: true }).fill("pie");
  await lab.getByTestId("ch-get").click();
  await expect(lab.getByTestId("lab-message")).toContainText("Λάθος");
  await lab.getByLabel("Κλειδί", { exact: true }).fill("μεγάλο κλειδί");
  await lab.getByTestId("ch-put").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  const load = page.getByTestId("load-lab");
  await load.getByLabel("Πλήθος κλειδιών").fill("31");
  await expect(load.getByTestId("lab-load")).toHaveAttribute("data-probe-max", "32");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί χρειάζεται ταφόπλακα" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("collision handling: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/collision-handling/#step-7");
  await expect(page.getByTestId("ch-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("resizing: fill, fixed, limit, wrong copy, rehash, split, cost, slow growth", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/resizing/#step-1");
  const scene = page.getByTestId("rs-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-table", "fig>tea,egg,,");
  await go(2);
  await expect(scene).toHaveAttribute(
    "data-table",
    "fig>tea>ham,egg>nut>rice>lime,oat>rye>jam,leek>milk",
  );
  await go(3);
  await expect(scene).toHaveAttribute("data-fresh", ",,,,,,,");
  await prev.click();
  await expect(page.getByTestId("waiting-chip")).toContainText("4/4 > 0,75");
  await go(4);
  await expect(page.getByTestId("lost-chip")).toContainText("είναι εδώ");
  await go(5);
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig,egg,,");
  await expect(page.locator('[data-counter="moves"]')).toContainText("3");
  await prev.click();
  await expect(page.getByTestId("move-chip")).toContainText("100357 mod 8 = 5");
  await expect(page.locator(".code-block .line.is-active")).toContainText("append");
  await go(6);
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig>ham,egg>nut,rye,");
  await go(7);
  await expect(scene).toHaveAttribute("data-table", "tea,,oat,,fig>ham,egg,,,,,,,,nut,rye,");
  await expect(page.getByTestId("bits-table")).toContainText("13 (+8)");
  await go(8);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-double", "45");
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-plus4", "165");
  await go(9);
  await expect(page.getByTestId("look-chip")).toContainText("pie: δεν υπάρχει");
  await expect(scene).toHaveAttribute("data-fresh", "");
  await go(10);
  await expect(page.getByTestId("limits-table")).toContainText("0,75");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("resizing: labs, wrong copy leaves two, validation, cost, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/resizing/playground/");
  const lab = page.getByTestId("rs-lab");
  const scene = lab.getByTestId("lab-rs");
  await expect(scene).toHaveAttribute("data-table", "tea,,,,fig>ham,egg,,");
  await lab.getByRole("button", { name: "απλή αντιγραφή (λάθος)" }).click();
  await expect(scene).toHaveAttribute("data-table", "fig>tea,egg,,,ham,,,");
  await lab.getByLabel("Κλειδί", { exact: true }).fill("fig");
  await lab.getByTestId("rs-get").click();
  await expect(lab.getByTestId("lab-message")).toContainText("Λάθος");
  await lab.getByTestId("rs-put").click();
  await expect(scene).toHaveAttribute("data-table", "fig>tea,egg,,,ham>fig,,,");
  await expect(lab.getByTestId("key-fig")).toHaveCount(2);
  await lab.getByLabel("Κλειδί", { exact: true }).fill("μεγάλο κλειδί");
  await lab.getByTestId("rs-put").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  const cost = page.getByTestId("cost-lab");
  await cost.getByLabel("Πλήθος εισαγωγών").fill("32");
  await expect(cost.getByTestId("cost-stats")).toContainText("1,41 με διπλασιασμό");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Ο κανόνας του διπλασιασμού" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("resizing: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/resizing/#step-7");
  await expect(page.getByTestId("rs-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("sets and maps: ask, unique, common, get, update, count, pair, groups, orders, floor", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/sets-and-maps/#step-1");
  const scene = page.getByTestId("sm-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-table", ",,,GR,FR,,CY,");
  await expect(page.getByTestId("probe-chip")).toContainText("δεν υπάρχει");
  await go(2);
  await expect(scene).toHaveAttribute("data-out", "GR,FR,CY,DE");
  await expect(page.getByTestId("skip-chip")).toContainText("ήδη μέσα");
  await expect(page.locator('[data-counter="list"]')).toContainText("13");
  await go(3);
  await expect(scene).toHaveAttribute("data-out", "FR,DE,GR");
  await go(4);
  await expect(page.getByTestId("out")).toContainText("SE → null");
  await go(5);
  await expect(page.getByTestId("wrote-chip")).toContainText("2 → 3");
  await prev.click();
  await expect(page.getByTestId("probe-chip")).toContainText("2283 mod 8 = 3");
  await expect(page.locator(".code-block .line.is-active")).toContainText("containsKey");
  await go(6);
  await expect(scene).toHaveAttribute("data-table", ",DE=1,,GR=3,FR=2,,CY=2,");
  await go(7);
  await expect(scene).toHaveAttribute("data-input", "5:hit,12:new,3:new,14:hit,9:wait");
  await go(8);
  await expect(scene).toHaveAttribute("data-table", "aet=eat+tea+ate,,act=act+cat,,,,now=now+own,");
  await go(9);
  const orders = page.getByTestId("order-scene");
  await expect(orders).toHaveAttribute("data-hash", "DE,SE,GR,FR,CY");
  await expect(orders).toHaveAttribute("data-linked", "GR,FR,CY,DE,SE");
  await expect(orders).toHaveAttribute("data-sorted", "CY,DE,FR,GR,SE");
  await go(10);
  await expect(page.getByTestId("floor-chip")).toContainText("floor(70) = 50");
  await prev.click();
  await expect(page.getByTestId("cmp-chip")).toContainText("100 > 70");
  await go(11);
  await expect(page.getByTestId("choice-table")).toContainText("500,5");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("sets and maps: labs, chains, validation, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/sets-and-maps/playground/");
  const lab = page.getByTestId("sm-lab");
  const scene = lab.getByTestId("lab-sm");
  const input = lab.getByLabel("Στοιχεία εισόδου");
  await input.fill("now cup own puc");
  await lab.getByTestId("sm-run").click();
  await expect(scene).toHaveAttribute("data-table", /now=1/);
  await lab.getByRole("button", { name: "ζευγάρι με άθροισμα" }).click();
  await input.fill("5 5");
  await lab.getByLabel("Στόχος").fill("10");
  await lab.getByTestId("sm-run").click();
  await expect(scene).toHaveAttribute("data-out", "0,1");
  await input.fill("1 2 x");
  await lab.getByTestId("sm-run").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  const order = page.getByTestId("order-lab");
  await order.getByLabel("Κλειδιά με σειρά άφιξης").fill("b A a b");
  await order.getByTestId("order-run").click();
  await expect(order.getByTestId("lab-order")).toHaveAttribute("data-sorted", "A,a,b");
  await expect(order.getByTestId("lab-order")).toHaveAttribute("data-linked", "b,A,a");
  const tier = page.getByTestId("tier-lab");
  await tier.getByLabel("Ποσότητα").fill("0");
  await expect(tier.getByTestId("floor-chip")).toContainText("null");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Η επιλογή του κλειδιού" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("sets and maps: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/sets-and-maps/#step-6");
  await expect(page.getByTestId("sm-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("bloom filters: direct, add, shared, no, maybe, false positive, service, removal, rates", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/bloom-filters/#step-1");
  const scene = page.getByTestId("bf-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(page.locator('[data-counter="trips"]')).toContainText("3");
  await go(2);
  await expect(scene).toHaveAttribute("data-bits", "000100100000");
  await go(3);
  await expect(scene).toHaveAttribute("data-bits", "000100111100");
  await expect(page.getByTestId("bit-chip")).toContainText("bit 8: ήταν ήδη 1");
  await go(4);
  await expect(page.getByTestId("answer-chip")).toContainText("σίγουρα όχι");
  await prev.click();
  await expect(page.getByTestId("bit-chip")).toContainText("bit 2: 0");
  await expect(page.locator(".code-block .line.is-active")).toContainText("!bits[index");
  await go(5);
  await expect(page.getByTestId("answer-chip")).toContainText("πιασμένο");
  await go(6);
  await expect(page.getByTestId("answer-chip")).toContainText("ψευδώς θετικό");
  await expect(page.getByTestId("setter-3")).toContainText("maria");
  await go(7);
  await expect(page.locator('[data-counter="trips"]')).toContainText("2");
  await expect(scene).toHaveAttribute("data-requests", /maria:hit.*irene:wasted/);
  await go(8);
  await expect(scene).toHaveAttribute("data-wrong", "negative");
  await expect(page.getByTestId("verdict")).toContainText("λάθος!");
  await go(9);
  await expect(page.getByTestId("rate-scene")).toBeVisible();
  await expect(page.getByTestId("fill-table")).toContainText("32");
  await go(10);
  await expect(page.getByTestId("hash-table")).toContainText("8 bit/κλειδί");
  await go(11);
  await expect(page.getByTestId("budget-table")).toContainText("1,25 MB");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("bloom filters: labs, wrong removal, validation, rates, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/bloom-filters/playground/");
  const lab = page.getByTestId("bf-lab");
  const scene = lab.getByTestId("lab-bf");
  const name = lab.getByLabel("Όνομα", { exact: true });
  await expect(scene).toHaveAttribute("data-wrong", "positive");
  await name.fill("nikos");
  await lab.getByTestId("bf-remove").click();
  await name.fill("eleni");
  await lab.getByTestId("bf-ask").click();
  await expect(scene).toHaveAttribute("data-wrong", "negative");
  await name.fill("zoe");
  await lab.getByTestId("bf-remove").click();
  await expect(lab.getByRole("alert")).toContainText("δεν υπάρχει");
  // another size rebuilds the filter from the stored names
  await lab.getByRole("button", { name: "16 bit" }).click();
  await expect(scene).toHaveAttribute("data-db", "maria,eleni");
  await expect(scene).toHaveAttribute("data-bits", /^[01]{16}$/);
  const rate = page.getByTestId("rate-lab");
  await rate.getByRole("slider", { name: "Bit ανά κλειδί" }).fill("8");
  await rate.getByRole("slider", { name: "Πλήθος hash functions" }).fill("6");
  await expect(rate.getByTestId("rate-stats")).toContainText("περίπου 6");
  await expect(rate.getByTestId("rate-stats")).toContainText("1 MB");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Διαλέγοντας m και k" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("bloom filters: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/bloom-filters/#step-7");
  await expect(page.getByTestId("bf-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("binary trees: build, leaves, depth, subtree, height, growth, sparse, chain, shapes, heights", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/binary-trees/#step-1");
  const scene = page.getByTestId("bt-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-nodes", "ΑΒΓ");
  await expect(scene.locator('[data-testid^="null-"]')).toHaveCount(4);
  await prev.click();
  await expect(scene).toHaveAttribute("data-nodes", "ΑΒ");
  await expect(page.locator(".code-block .line.is-active")).toContainText("parent.left = child");
  await go(2);
  await expect(scene).toHaveAttribute("data-marked", "ΔΕΖΗ");
  await go(3);
  await expect(scene).toHaveAttribute("data-path", "ΑΒΕ");
  await expect(page.getByTestId("value-chip")).toContainText("βάθος 2");
  await go(4);
  await expect(scene).toHaveAttribute("data-returned", "Δ1,Ε1,Β3");
  await expect(page.getByTestId("node-Γ")).toHaveAttribute("data-role", "off");
  await expect(page.locator('[data-counter="calls"]')).toContainText("7");
  await go(5);
  await expect(page.getByTestId("value-chip")).toContainText("επιστρέφει 3");
  await prev.click();
  await expect(page.getByTestId("value-chip")).toContainText("επιστρέφει 1");
  await expect(scene).toHaveAttribute("data-path", "ΑΓ");
  await go(6);
  await expect(scene.locator('[data-testid^="node-"]')).toHaveCount(15);
  await go(7);
  await expect(scene.locator('[data-testid^="slot-"]')).toHaveCount(10);
  await go(8);
  await expect(page.getByTestId("value-chip")).toContainText("βάθος 6");
  await go(9);
  const shape = (id: string) => page.locator(`[data-shape="${id}"]`);
  await expect(shape("balanced")).toHaveAttribute("data-ok", "false");
  await prev.click();
  await expect(shape("balanced")).toHaveAttribute("data-ok", "true");
  await expect(shape("full")).toHaveAttribute("data-ok", "false");
  await go(10);
  await expect(page.getByTestId("height-scene")).toHaveAttribute("data-tall", "31");
  await expect(page.getByTestId("height-scene")).toHaveAttribute("data-low", "5");
  await go(11);
  await expect(page.getByTestId("height-table")).toContainText("999.999");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("binary trees: build a tree by hand, measure it, levels, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/binary-trees/playground/");
  const lab = page.getByTestId("bt-lab");
  const scene = lab.getByTestId("lab-bt");
  const shape = (id: string) => lab.locator(`[data-shape="${id}"]`);
  await lab.getByRole("button", { name: "perfect" }).click();
  await expect(scene).toHaveAttribute("data-nodes", "ΑΒΔΕΓΖΗ");
  // a node takes its subtree with it, and its children's places are not offered any more
  await lab.getByRole("button", { name: "Κόμβος Β: αφαίρεση του υποδέντρου" }).click();
  await expect(scene).toHaveAttribute("data-nodes", "ΑΓΖΗ");
  await expect(shape("balanced")).toHaveAttribute("data-ok", "false");
  await expect(lab.getByRole("button", { name: "Άδεια θέση: βάθος 2, θέση 1" })).toHaveCount(0);
  // the same from the keyboard
  await lab.getByRole("button", { name: "Άδεια θέση: βάθος 1, θέση 1" }).focus();
  await page.keyboard.press("Enter");
  await expect(scene).toHaveAttribute("data-nodes", /Β/);
  await expect(shape("full")).toHaveAttribute("data-ok", "true");
  await lab.getByTestId("bt-size").click();
  await expect(lab.getByTestId("lab-message")).toContainText("1 + 1 + 3 = 5");
  await lab.getByTestId("bt-height").click();
  await expect(lab.getByTestId("lab-message")).toContainText("= 2");
  const level = page.getByTestId("level-lab");
  await level.getByRole("slider", { name: "Πλήθος κόμβων" }).fill("8");
  await expect(level.getByTestId("lab-levels")).toHaveAttribute("data-levels", "1,2,4,1");
  await expect(level.getByTestId("level-stats")).toContainText("Μικρότερο ύψος 3, μεγαλύτερο 7");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Ο ορισμός είναι αναδρομικός" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("binary trees: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/binary-trees/#step-6");
  await expect(page.getByTestId("bt-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("tree traversals: passes, three orders, queue, stack, memory, expression, rebuild", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/tree-traversals/#step-1");
  const scene = page.getByTestId("tt-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(page.getByTestId("now-chip")).toContainText("3ο πέρασμα");
  await go(2);
  await expect(scene).toHaveAttribute("data-out", "ΑΒΔΕΓΖΗ");
  await go(3);
  await expect(scene).toHaveAttribute("data-out", "ΔΒΕΑΖΓΗ");
  await prev.click();
  await expect(page.getByTestId("now-chip")).toContainText("όχι ακόμη");
  await expect(page.getByTestId("calls")).toContainText("Α Γ Η");
  await expect(page.locator(".code-block .line.is-active")).toContainText("inorder(n.left, out)");
  await go(4);
  await expect(scene).toHaveAttribute("data-out", "ΔΕΒΖΗΓΑ");
  await go(5);
  await expect(scene).toHaveAttribute("data-pre", "ΑΒΔΕΓΖΗ");
  await expect(scene).toHaveAttribute("data-in", "ΔΒΕΑΖΓΗ");
  await expect(scene).toHaveAttribute("data-post", "ΔΕΒΖΗΓΑ");
  await go(6);
  await expect(scene).toHaveAttribute("data-out", "ΑΒΓΔΕΖΗ");
  await prev.click();
  await expect(scene).toHaveAttribute("data-queue", "Η");
  await go(7);
  await expect(scene).toHaveAttribute("data-out", "ΑΒΔΕΓΖΗ");
  await go(8);
  await expect(page.getByTestId("peak-scene")).toHaveAttribute("data-queue", "128");
  await expect(page.getByTestId("peak-scene")).toHaveAttribute("data-stack", "8");
  await go(9);
  await expect(page.getByTestId("now-chip")).toContainText("= 35");
  await go(10);
  await expect(scene.locator('[data-testid^="node-"]')).toHaveCount(7);
  await go(11);
  await expect(page.getByTestId("order-table")).toContainText("Δ Ε Β Ζ Η Γ Α");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("tree traversals: labs, own tree, rebuild and impossible pair, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/tree-traversals/playground/");
  const lab = page.getByTestId("tt-lab");
  const scene = lab.getByTestId("lab-tt");
  await expect(scene).toHaveAttribute("data-out", "ΔΒΚΕΑΓΞΗ");
  await lab.getByRole("button", { name: "Κόμβος Β: αφαίρεση του υποδέντρου" }).click();
  await expect(scene).toHaveAttribute("data-out", "ΑΓΞΗ");
  await lab.getByRole("button", { name: "Άδεια θέση: βάθος 1, θέση 1" }).click();
  await lab.getByRole("button", { name: "level-order" }).click();
  await expect(scene).toHaveAttribute("data-out", "ΑΒΓΗΞ");
  await lab.getByRole("button", { name: "αλυσίδα", exact: true }).click();
  await expect(lab.getByTestId("lab-peak")).toContainText("το πολύ: 1");
  await lab.getByRole("button", { name: "post-order" }).click();
  await expect(lab.getByTestId("lab-peak")).toContainText("το πολύ: 4");
  const rebuild = page.getByTestId("rebuild-lab");
  await rebuild.getByRole("button", { name: "δεξιά αλυσίδα" }).click();
  await expect(rebuild.locator('[data-testid^="node-"]')).toHaveCount(4);
  await rebuild.getByRole("button", { name: "αδύνατο" }).click();
  await expect(rebuild.getByRole("alert")).toContainText("Κανένα δέντρο");
  await rebuild.getByLabel("Σειρά in-order").fill("β α γ");
  await rebuild.getByTestId("rebuild-run").click();
  await expect(rebuild.getByRole("alert")).toHaveCount(0);
  await expect(rebuild.locator('[data-testid^="node-"]')).toHaveCount(3);
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Μνήμη: ύψος ή πλάτος" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("tree traversals: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/tree-traversals/#step-5");
  await expect(page.getByTestId("tt-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("lowest common ancestor: every way on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/lowest-common-ancestor/#step-1");
  const scene = page.getByTestId("lca-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-answer", "");
  await go(2);
  await expect(scene).toHaveAttribute("data-path", "Ι,Ε,Β,Α");
  await go(3);
  await expect(scene).toHaveAttribute("data-answer", "Β");
  await prev.click();
  await expect(page.getByTestId("chip-Ε")).toContainText("όχι στο σύνολο");
  await expect(page.getByTestId("lca-answer")).toHaveText("–");
  await go(4);
  await expect(page.getByTestId("chip-Α")).toContainText("p = q");
  await expect(page.getByTestId("lca-count")).toHaveText("5");
  await go(5);
  await expect(scene).toHaveAttribute("data-answer", "Ε");
  await go(6);
  await expect(scene).toHaveAttribute("data-answer", "Β");
  await prev.click();
  await expect(page.getByTestId("lca-calls")).toHaveText("Α Γ");
  await expect(page.locator(".code-block .line.is-active")).toContainText(
    "return left != null ? left : right",
  );
  await go(7);
  await expect(page.getByTestId("lca-count")).toHaveText("5");
  await expect(scene).toHaveAttribute("data-right", "true");
  await go(8);
  await expect(page.getByTestId("chip-Β")).toContainText("λάθος απάντηση");
  await expect(page.getByTestId("lca-question")).toContainText("Ω (δεν υπάρχει)");
  await go(9);
  await expect(scene).toHaveAttribute("data-answer", "null");
  await expect(page.getByTestId("lca-found")).toHaveText("1 από 2");
  await go(10);
  await expect(scene).toHaveAttribute("data-path", "60,20,40");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-walk", "255");
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-search", "7");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("lowest common ancestor: labs, own question, missing node, search tree, tabs", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/lowest-common-ancestor/playground/");
  const lab = page.getByTestId("lca-lab");
  const scene = lab.getByTestId("lab-lca");
  await expect(scene).toHaveAttribute("data-answer", "Α");
  await lab.getByRole("button", { name: "Κόμβος Δ: κάν' τον p" }).click();
  await lab.getByRole("button", { name: "Κόμβος Λ: κάν' τον q" }).click();
  await expect(scene).toHaveAttribute("data-answer", "Β");
  await lab.getByRole("button", { name: "Άδεια θέση: βάθος 3, θέση 1" }).click();
  await expect(scene.locator('[data-testid^="node-"]')).toHaveCount(11);
  await lab.getByRole("button", { name: "αφαιρεί κόμβους" }).click();
  await lab.getByRole("button", { name: "Κόμβος Ε: αφαίρεση του υποδέντρου" }).click();
  await expect(scene).toHaveAttribute("data-right", "false");
  await expect(lab.getByRole("button", { name: "ανεβαίνουν μαζί" })).toBeDisabled();
  await lab.getByRole("button", { name: "με μετρητή", exact: true }).click();
  await expect(scene).toHaveAttribute("data-answer", "null");
  await lab.getByRole("button", { name: "αλυσίδα" }).click();
  await lab.getByRole("button", { name: "ανεβαίνουν μαζί" }).click();
  await expect(scene).toHaveAttribute("data-answer", "Δ");
  const split = page.getByTestId("split-lab");
  await split.getByRole("button", { name: "3 και 9" }).click();
  await expect(split.getByTestId("lab-split")).toHaveAttribute("data-answer", "8");
  await split.getByRole("button", { name: "Τιμή 12: κάν' την p" }).click();
  await expect(split.getByTestId("lab-split")).toHaveAttribute("data-answer", "12");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Πολλές ερωτήσεις" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("lowest common ancestor: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/lowest-common-ancestor/#step-6");
  await expect(page.getByTestId("lca-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("binary search trees: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/binary-search-trees/#step-1");
  const scene = page.getByTestId("bst-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(page.getByTestId("bst-smaller")).toHaveText("9 20 32");
  await go(2);
  await expect(scene).toHaveAttribute("data-path", "44,71,58");
  await prev.click();
  await expect(page.getByTestId("chip-71")).toContainText("58 < 71: αριστερά");
  await expect(page.locator(".code-block .line.is-active")).toContainText("n = n.left");
  await expect(page.getByTestId("bst-answer")).toHaveText("–");
  await go(3);
  await expect(scene).toHaveAttribute("data-answer", "null");
  await expect(page.getByTestId("hole")).toBeVisible();
  await go(4);
  await expect(page.getByTestId("chip-37")).toContainText("νέος κόμβος");
  await expect(scene).toHaveAttribute("data-values", "9,20,32,37,44,58,71,90");
  await go(5);
  await expect(scene).toHaveAttribute("data-out", "9,20,32,37,44,58,71,90");
  await go(6);
  await expect(scene).toHaveAttribute("data-answer", "32");
  await go(7);
  await expect(scene).toHaveAttribute("data-out", "32,37,44");
  await expect(page.getByTestId("bst-count")).toHaveText("4");
  await go(8);
  await expect(page.getByTestId("chip-44")).toContainText("λέει true");
  await expect(scene).toHaveAttribute("data-wrong", "37");
  await go(9);
  await expect(scene).toHaveAttribute("data-verdict", "false");
  await expect(page.getByTestId("bst-bounds")).toHaveText("(44, 71)");
  await go(10);
  await expect(scene).toHaveAttribute("data-rows", "7");
  await expect(page.getByTestId("bst-count")).toHaveText("21");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-sorted", "15,5");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("binary search trees: labs, own values, broken rule, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/binary-search-trees/playground/");
  const lab = page.getByTestId("bst-lab");
  const scene = lab.getByTestId("lab-bst");
  await expect(scene).toHaveAttribute("data-answer", "58");
  const op = (name: string) => lab.getByRole("button", { name, exact: true });
  await op("εισαγωγή").click();
  await expect(scene).toHaveAttribute("data-values", "9,20,32,37,44,58,71,90");
  // the new value stays in the tree for the next operation
  await lab.getByTestId("lab-value").fill("40");
  await op("floor").click();
  await expect(scene).toHaveAttribute("data-answer", "37");
  await lab.getByTestId("lab-value").fill("abc");
  await expect(op("αναζήτηση")).toBeDisabled();
  await lab.getByRole("button", { name: "Αναζήτηση του 9", exact: true }).click();
  await expect(scene).toHaveAttribute("data-path", "44,20,9");
  await op("ταξινομημένη").click();
  await expect(scene).toHaveAttribute("data-rows", "7");
  await expect(lab.getByTestId("lab-shape")).toContainText("Ύψος 6, το μικρότερο δυνατό 2");
  const rule = page.getByTestId("rule-lab");
  const tree = rule.getByTestId("lab-rule");
  await expect(rule.getByTestId("rule-compare")).toContainText(
    "Μόνο τα παιδιά: true. Με όρια: false",
  );
  const node = rule.getByRole("button", { name: "Επιλογή του 37 για ανταλλαγή" });
  await node.focus();
  await page.keyboard.press("Enter");
  // an outline inside the scaled scene would cover the neighbours
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe(
    "none",
  );
  await rule.getByRole("button", { name: "Ανταλλαγή του 37 με το 44" }).click();
  await expect(tree).toHaveAttribute("data-wrong", "");
  await expect(rule.getByTestId("rule-compare")).toContainText("Είναι δέντρο αναζήτησης: ναι");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Τι κάνεις με τις ίσες τιμές" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("binary search trees: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/binary-search-trees/#step-3");
  await expect(page.getByTestId("bst-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("bst deletion: every case on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/bst-deletion/#step-1");
  const scene = page.getByTestId("del-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-lost", "9,32,37");
  await go(2);
  await expect(page.getByTestId("del-case-1")).toHaveText("32 58");
  await go(3);
  await expect(page.getByTestId("hole")).toBeVisible();
  await expect(scene).toHaveAttribute("data-gone", "9");
  await go(4);
  await expect(page.getByTestId("chip-64")).toContainText("ανέβηκε");
  await go(5);
  await expect(page.getByTestId("chip-58")).toContainText("αντικαταστάτης");
  await expect(scene).toHaveAttribute("data-target", "44");
  await go(6);
  await expect(scene).toHaveAttribute("data-root", "58");
  await expect(scene).toHaveAttribute("data-values", "9,20,32,37,58,64,71,90");
  await prev.click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("n.left == null");
  await expect(scene).toHaveAttribute("data-values", "9,20,32,37,58,58,64,71,90");
  await go(7);
  await expect(page.getByTestId("del-heir")).toHaveText("90");
  await go(8);
  await expect(scene).toHaveAttribute("data-root", "37");
  await go(9);
  await expect(page.getByTestId("del-handle")).toHaveText("στο 71");
  await prev.click();
  await expect(page.getByTestId("del-handle")).toHaveText("στο 44");
  await expect(page.getByTestId("chip-44")).toContainText("root: ακόμη εδώ");
  await go(10);
  await expect(page.getByTestId("del-answer")).toHaveText("false");
  await expect(scene).toHaveAttribute("data-dead", "44");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-removed", "3,5");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("bst deletion: labs, deletions in a row, undo, marks, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/bst-deletion/playground/");
  const lab = page.getByTestId("del-lab");
  const scene = lab.getByTestId("lab-del");
  const drop = (x: number) =>
    lab.getByRole("button", { name: `Διαγραφή του ${x}`, exact: true }).click();
  await drop(44);
  await expect(scene).toHaveAttribute("data-root", "58");
  // browsers outline SVG elements on a mouse click too, scaled with the scene
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe(
    "none",
  );
  await lab.getByRole("button", { name: "η προηγούμενη τιμή" }).click();
  await expect(scene).toHaveAttribute("data-root", "37");
  await drop(37);
  await expect(scene).toHaveAttribute("data-values", "9,20,32,58,64,71,90");
  await lab.getByRole("button", { name: "αναίρεση" }).click();
  await expect(scene).toHaveAttribute("data-values", "9,20,32,37,58,64,71,90");
  await lab.getByRole("button", { name: "αλυσίδα" }).click();
  for (const x of [10, 20, 30, 40, 50, 60]) await drop(x);
  await expect(scene).toHaveAttribute("data-values", "");
  await expect(lab.getByTestId("lab-height")).toContainText("Το δέντρο άδειασε");
  const marks = page.getByTestId("mark-lab");
  const tree = marks.getByTestId("lab-mark");
  await marks.getByRole("button", { name: "Σημάδι στο 44" }).click();
  await marks.getByRole("button", { name: "Σημάδι στο 20" }).click();
  await expect(tree).toHaveAttribute("data-dead", "44,20");
  await marks.getByRole("button", { name: "Επαναφορά του 44" }).click();
  await expect(tree).toHaveAttribute("data-dead", "20");
  await marks.getByRole("button", { name: "καθάρισμα" }).click();
  await expect(tree).toHaveAttribute("data-values", "9,32,37,44,58,64,71,90");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Τι κάνουν πολλές διαγραφές" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("bst deletion: mobile stage and tabs without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/bst-deletion/#step-6");
  await expect(page.getByTestId("del-scene")).toBeInViewport();
  // a short title used to leave the tabs a few pixels beside it
  for (const id of ["tab-visual", "tab-theory"])
    await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("balanced trees: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/balanced-trees/#step-1");
  const scene = page.getByTestId("bal-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(page.getByTestId("bal-lean")).toHaveText("12 (+2)");
  await go(2);
  await expect(scene).toHaveAttribute("data-root", "25");
  await expect(page.getByTestId("bal-height")).toHaveText("1");
  await go(3);
  await expect(page.getByTestId("bal-lean")).toHaveText("–");
  await expect(scene).toHaveAttribute("data-height", "3");
  await go(4);
  await expect(page.getByTestId("bal-rotations")).toHaveText("1");
  await go(5);
  await expect(scene).toHaveAttribute("data-mid", "38");
  await prev.click();
  await expect(page.getByTestId("chip-38")).toContainText("άλλαξε πλευρά");
  await expect(page.locator(".code-block .line.is-active")).toContainText("n.right = up.left");
  await go(6);
  await expect(page.getByTestId("chip-25")).toContainText("γέρνει +2");
  await go(7);
  await expect(scene).toHaveAttribute("data-root", "38");
  await expect(page.getByTestId("bal-rotations")).toHaveText("2");
  await go(8);
  await expect(scene).toHaveAttribute("data-root", "25");
  await expect(page.getByTestId("bal-rotations")).toHaveText("2");
  await go(9);
  await expect(scene).toHaveAttribute("data-verdict", "true");
  await expect(page.getByTestId("node-63")).toHaveAttribute("data-role", "over");
  await go(10);
  await expect(scene).toHaveAttribute("data-height", "2");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-avl", "4");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("balanced trees: labs, own values, own rotations, own colours, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/balanced-trees/playground/");
  const lab = page.getByTestId("avl-lab");
  for (const x of [80, 85, 90, 95]) {
    await lab.getByTestId("lab-value").fill(String(x));
    await lab.getByRole("button", { name: "εισαγωγή" }).click();
  }
  await expect(lab.getByTestId("lab-avl")).toHaveAttribute("data-height", "3");
  await expect(lab.getByTestId("avl-compare")).toContainText("χωρίς διόρθωση: 10");
  await lab.getByRole("button", { name: "Διαγραφή του 47", exact: true }).click();
  await expect(lab.getByTestId("lab-avl")).toHaveAttribute("data-root", "56");
  const turn = page.getByTestId("rotate-lab");
  for (const id of [12, 38]) {
    await turn.getByRole("button", { name: `Επιλογή του ${id}`, exact: true }).click();
    await turn.getByRole("button", { name: "περιστροφή αριστερά" }).click();
  }
  await expect(turn.getByTestId("rotate-goal")).toContainText("Κινήσεις: 2. Ύψος 2, στόχος 2.");
  await turn.getByRole("button", { name: "από την αρχή" }).click();
  await expect(turn.getByTestId("lab-rotate")).toHaveAttribute("data-height", "4");
  const paint = page.getByTestId("color-lab");
  await paint.getByRole("button", { name: "Άλλαξε χρώμα στο 74" }).click();
  await expect(paint.getByTestId("lab-color")).toHaveAttribute("data-verdict", "false");
  await paint.getByRole("button", { name: "Άλλαξε χρώμα στο 74" }).click();
  await expect(paint.getByTestId("lab-color")).toHaveAttribute("data-verdict", "true");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Οι τέσσερις περιπτώσεις" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("balanced trees: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/balanced-trees/#step-7");
  await expect(page.getByTestId("bal-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("tries: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/tries/#step-1");
  const scene = page.getByTestId("trie-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-words", "ΝΕΟ");
  await go(2);
  await expect(page.getByTestId("trie-size")).toHaveText("5 για 7");
  await prev.click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("new Node()");
  await go(3);
  await expect(page.getByTestId("badge-ΝΕΟ")).toBeVisible();
  await expect(page.getByTestId("badge-ΝΕΟΣ")).toBeVisible();
  await go(4);
  await expect(page.getByTestId("trie-answer")).toHaveText("true");
  await go(5);
  await expect(page.getByTestId("chip-ΠΟΤ")).toContainText("μόνο αρχή λέξης");
  await expect(page.getByTestId("trie-answer")).toHaveText("false");
  await go(6);
  await expect(scene).toHaveAttribute("data-missing", "ΝΟ");
  await expect(page.getByTestId("trie-count")).toHaveText("1");
  await go(7);
  await expect(scene).toHaveAttribute("data-out", "ΝΕΟ,ΝΕΟΣ,ΝΕΡΟ");
  await expect(page.getByTestId("node-ΠΟΤ")).toHaveAttribute("data-role", "off");
  await go(8);
  await expect(page.getByTestId("chip-ΝΕΟΣ")).toContainText("η μακρύτερη");
  await go(9);
  await expect(page.getByTestId("hole")).toHaveCount(2);
  await expect(scene).toHaveAttribute("data-words", "ΝΕΟ,ΝΕΟΣ,ΠΟΤΕ,ΠΟΤΟ");
  await go(10);
  await expect(page.getByTestId("trie-slots")).toHaveText("2 από 24");
  await expect(page.getByTestId("run-message")).toContainText("11 γεμάτες από 288");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-set", "3000");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("tries: labs, own words, accents, suggestions, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/tries/playground/");
  const lab = page.getByTestId("trie-lab");
  const scene = lab.getByTestId("lab-trie");
  const op = (name: string) => lab.getByRole("button", { name, exact: true });
  await lab.getByTestId("lab-word").fill("ποτάμι");
  await op("εισαγωγή").click();
  await expect(lab.getByTestId("lab-size")).toContainText("6 λέξεις με 25 γράμματα σε 14 κόμβους");
  await op("διαγραφή").click();
  await expect(scene).toHaveAttribute("data-nodes", "11");
  await lab.getByTestId("lab-word").fill("ποτ");
  await op("υπάρχει;").click();
  await expect(scene).toHaveAttribute("data-answer", "false");
  await op("Λέξεις που αρχίζουν από ΝΕΟ").click();
  await expect(scene).toHaveAttribute("data-out", "ΝΕΟ,ΝΕΟΣ");
  await lab.getByTestId("lab-word").fill("cat");
  await expect(op("εισαγωγή")).toBeDisabled();
  await expect(lab.getByTestId("lab-hint")).toContainText("Μόνο ελληνικά");
  const type = page.getByTestId("type-lab");
  await type.getByTestId("type-input").fill("Νέ");
  await expect(type.getByTestId("type-words").getByRole("button")).toHaveText(["νέος", "νερό"]);
  await type.getByTestId("type-input").fill("ξ");
  await expect(type).toContainText("καμία λέξη δεν αρχίζει έτσι");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Radix tree" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("tries: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/tries/#step-7");
  await expect(page.getByTestId("trie-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("segment-trees: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/segment-trees/#step-1");
  const scene = page.getByTestId("seg-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(page.getByTestId("seg-fixed")).toHaveText("6 από 8");
  await expect(page.getByTestId("tray-prefix")).toBeVisible();
  await go(2);
  await expect(scene).toHaveAttribute("data-root", "36");
  await expect(page.getByTestId("seg-built")).toHaveText("15 από 15");
  await expect(page.getByTestId("span-0-3")).toBeVisible();
  await prev.click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("combine(tree[2 * i]");
  await go(3);
  await expect(scene).toHaveAttribute("data-taken", "0-3");
  await expect(page.getByTestId("node-4-7")).toHaveAttribute("data-role", "off");
  await go(4);
  await expect(scene).toHaveAttribute("data-answer", "23");
  await expect(page.getByTestId("seg-count")).toHaveText("11");
  await expect(page.getByTestId("chip-0-7")).toContainText("άθροισμα 23");
  await go(5);
  await expect(scene).toHaveAttribute("data-root", "33");
  await expect(page.getByTestId("seg-count")).toHaveText("4");
  await go(6);
  await expect(scene).toHaveAttribute("data-answer", "1");
  await go(7);
  await expect(page.getByTestId("badge-7-7")).toHaveText("15");
  await expect(page.getByTestId("tray-storage")).toBeVisible();
  await go(8);
  await expect(scene).toHaveAttribute("data-n", "6");
  await expect(page.getByTestId("badge-4-4")).toHaveText("13");
  await go(9);
  await expect(scene).toHaveAttribute("data-lazy", "2-3:2,4-7:2");
  await expect(scene).toHaveAttribute("data-root", "48");
  await go(10);
  await expect(scene).toHaveAttribute("data-answer", "11");
  await expect(scene).toHaveAttribute("data-lazy", "2-3:2,4-5:2,6-7:2");
  await expect(page.getByTestId("node-6-6")).toHaveAttribute("data-role", "off");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-tree", /^\d\d$/);
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("segment-trees: labs, own array, minimum, range add, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/segment-trees/playground/");
  const lab = page.getByTestId("seg-lab");
  const scene = lab.getByTestId("lab-seg");
  const act = (name: string) => lab.getByRole("button", { name, exact: true });
  await act("ερώτηση l…r").click();
  await expect(scene).toHaveAttribute("data-answer", "23");
  await expect(lab.getByTestId("lab-check")).toContainText("Ίδια απάντηση");
  await lab.getByTestId("lab-cells").fill("4, -2, 9, 1, 7");
  await act("χρήση").click();
  await expect(scene).toHaveAttribute("data-n", "5");
  await lab.getByTestId("lab-r").fill("3");
  await act("ελάχιστο").click();
  await act("ερώτηση l…r").click();
  await expect(scene).toHaveAttribute("data-answer", "-2");
  await expect(act("+τιμή στα l…r")).toBeDisabled();
  await act("άθροισμα").click();
  await act("+τιμή στα l…r").click();
  await expect(scene).toHaveAttribute("data-root", "31");
  await lab.getByTestId("lab-cells").fill("1, x");
  await expect(act("χρήση")).toBeDisabled();
  const scale = page.getByTestId("scale-lab");
  await scale.getByRole("button", { name: "1.000.000" }).click();
  await expect(scale.getByTestId("scale-most")).toHaveText(/^[1-4]$/);
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Fenwick tree" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("segment-trees: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/segment-trees/#step-4");
  await expect(page.getByTestId("seg-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("binary-heaps: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/binary-heaps/#step-1");
  const scene = page.getByTestId("heap-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-answer", "true");
  await expect(page.getByTestId("heap-compares")).toHaveText("5");
  await go(2);
  await expect(page.getByTestId("chip-4")).toContainText("βρέθηκε");
  await go(3);
  await expect(page.getByTestId("badge-h5")).toHaveText("5");
  await go(4);
  await expect(scene).toHaveAttribute("data-values", "3,5,4,9,7,12,8");
  await expect(page.getByTestId("heap-swaps")).toHaveText("1");
  await prev.click();
  await prev.click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("swap(i, parent(i))");
  await go(5);
  await expect(scene).toHaveAttribute("data-values", "1,3,4,5,7,12,8,9");
  await go(6);
  await expect(scene).toHaveAttribute("data-out", "3");
  await expect(page.getByTestId("tray-out")).toBeVisible();
  await go(7);
  await expect(scene).toHaveAttribute("data-bad", "2");
  await go(8);
  await expect(scene).toHaveAttribute("data-values", "2,5,3,10,12,4");
  await go(9);
  await expect(scene).toHaveAttribute("data-kind", "max");
  await expect(page.getByTestId("heap-top")).toHaveText("12");
  await go(10);
  await expect(page.getByTestId("heap-swaps")).toHaveText("10");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-heap", /^\d\d$/);
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("binary-heaps: labs, push, pop, remove by click, max-heap, rule check, tabs", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/binary-heaps/playground/");
  const lab = page.getByTestId("heap-lab");
  const scene = lab.getByTestId("lab-heap");
  const act = (name: string) => lab.getByRole("button", { name, exact: true });
  await lab.getByTestId("lab-x").fill("1");
  await act("push").click();
  await expect(scene).toHaveAttribute("data-values", "1,5,3,9,7,12,8");
  await act("pop").click();
  await expect(scene).toHaveAttribute("data-out", "1");
  await lab.getByRole("button", { name: "Αφαίρεση του 9" }).click();
  await expect(scene).toHaveAttribute("data-out", "9");
  await act("max-heap").click();
  await expect(scene).toHaveAttribute("data-kind", "max");
  await expect(lab.getByTestId("heap-top")).toHaveText("12");
  await lab.getByTestId("lab-x").fill("500");
  await expect(act("push")).toBeDisabled();
  const rule = page.getByTestId("rule-lab");
  await expect(rule.getByTestId("rule-verdict")).toContainText("2 → 0");
  await rule.getByRole("button", { name: "ταξινομημένος" }).click();
  await expect(rule.getByTestId("rule-verdict")).toContainText("Είναι min-heap");
  await rule.getByRole("button", { name: "max-heap" }).click();
  await expect(rule.getByTestId("rule-verdict")).toContainText("Δεν είναι max-heap");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Στη Java" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("binary-heaps: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/binary-heaps/#step-6");
  await expect(page.getByTestId("heap-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("building-a-heap: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/building-a-heap/#step-1");
  const scene = page.getByTestId("heap-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-broken", "1,2,3,4,5");
  await go(2);
  await expect(page.getByTestId("node-h3")).toHaveAttribute("data-role", "found");
  await go(3);
  await expect(scene).toHaveAttribute("data-values", "9,7,4,3,5,8");
  await go(5);
  await expect(scene).toHaveAttribute("data-values", "3,5,4,7,9,8");
  await expect(page.getByTestId("heap-swaps")).toHaveText("4");
  await prev.click();
  await prev.click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("swap(a, i, c)");
  await go(6);
  await expect(page.getByTestId("heap-swaps")).toHaveText("11");
  await go(7);
  await expect(page.getByTestId("heap-swaps")).toHaveText("34");
  await go(8);
  await expect(scene).toHaveAttribute("data-broken", "1,2");
  await go(9);
  await expect(page.getByTestId("badge-f0")).toHaveText("3");
  await go(10);
  await expect(scene).toHaveAttribute("data-kind", "max");
  await expect(scene).toHaveAttribute("data-values", "9,7,8,3,5,4");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-build", /^[23]/);
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("building-a-heap: labs, three ways, own array, race, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/building-a-heap/playground/");
  const lab = page.getByTestId("build-lab");
  const verdict = lab.getByTestId("build-verdict");
  await expect(verdict).toContainText("Βγήκε heap: 3, 5, 4, 7, 9, 8. 4 ανταλλαγές");
  await lab.getByRole("button", { name: "εισαγωγές μία μία" }).click();
  await expect(verdict).toContainText("Βγήκε heap");
  await lab.getByRole("button", { name: "λάθος σειρά σπάει" }).click();
  await lab.getByRole("button", { name: "λάθος σειρά", exact: true }).click();
  await expect(verdict).toContainText("Δεν βγήκε heap");
  await lab.getByTestId("build-input").fill("1, x");
  await expect(verdict).toContainText("ακέραιοι");
  const race = page.getByTestId("race-lab");
  await race.getByRole("button", { name: "αύξουσα" }).click();
  await race.getByRole("button", { name: "15", exact: true }).click();
  await expect(race.getByTestId("race-note")).toContainText("δεν ξεπερνούν ποτέ τις 11");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Γιατί O(n)" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("building-a-heap: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/building-a-heap/#step-6");
  await expect(page.getByTestId("heap-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("priority-queues: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/priority-queues/#step-1");
  const scene = page.getByTestId("pq-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-next", "Β");
  await expect(scene).toHaveAttribute("data-waiting", "Α5,Β3,Γ4");
  await go(3);
  await expect(scene).toHaveAttribute("data-next", "Ε");
  await expect(page.getByTestId("pq-work")).toHaveText("2, 2");
  await prev.click();
  await prev.click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("swap(i, (i - 1) / 2)");
  await go(4);
  await expect(scene).toHaveAttribute("data-served", "Ε1");
  await go(5);
  await expect(scene).toHaveAttribute("data-served", "Β1,Γ3");
  await go(6);
  await expect(scene).toHaveAttribute("data-served", "Β1,Α3");
  await go(7);
  await expect(scene).toHaveAttribute("data-next", "Δ");
  await go(8);
  await expect(scene).toHaveAttribute("data-queue", /Δ6\*/);
  await go(9);
  await expect(scene).toHaveAttribute("data-waiting", "Α5,Β3,Γ4,Δ2");
  await go(10);
  await expect(page.getByTestId("pq-now")).toHaveText("t = 0");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-heap", /^\d\d$/);
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("priority-queues: labs, arrivals, service, changes, fairness, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/priority-queues/playground/");
  const lab = page.getByTestId("triage-lab");
  const scene = lab.getByTestId("lab-pq");
  const act = (name: string) => lab.getByRole("button", { name, exact: true });
  await lab.getByTestId("lab-pri").fill("0");
  await act("άφιξη").click();
  await expect(scene).toHaveAttribute("data-next", "Δ");
  await act("εξυπηρέτηση").click();
  await expect(scene).toHaveAttribute("data-served", "Δ0");
  await act("νέα εγγραφή").click();
  await lab.getByTestId("lab-who").selectOption("Γ");
  await lab.getByTestId("lab-pri").fill("1");
  await act("αλλαγή").click();
  await expect(lab.getByTestId("lab-hint")).toContainText("1 παλιά εγγραφή");
  await expect(scene).toHaveAttribute("data-next", "Γ");
  await act("χάρτη θέσεων").click();
  await lab.getByTestId("lab-pri").fill("-3");
  await expect(act("άφιξη")).toBeDisabled();
  const fair = page.getByTestId("fair-lab");
  await expect(fair.getByTestId("fair-unfair")).toContainText("1 φορά");
  await expect(fair.getByTestId("fair-fair")).toContainText("κανείς δεν πέρασε");
  await fair.getByRole("button", { name: "όλοι ίδιοι" }).click();
  await expect(fair.getByTestId("fair-fair")).toContainText(/Α4\s*Β4\s*Γ4/);
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Ισοπαλίες και σταθερότητα" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("priority-queues: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/priority-queues/#step-3");
  await expect(page.getByTestId("pq-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("top-k: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/top-k/#step-1");
  const scene = page.getByTestId("topk-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  const prev = page.getByRole("button", { name: "Προηγούμενη πράξη" });
  await expect(scene).toHaveAttribute("data-top", "2");
  await go(2);
  await expect(scene).toHaveAttribute("data-top", "5");
  await expect(scene).toHaveAttribute("data-kept", "9,7,5");
  await go(3);
  await expect(scene).toHaveAttribute("data-dropped", "1");
  await prev.click();
  await expect(page.locator(".code-block .line.is-active")).toContainText("for (int x : stream)");
  await go(4);
  await expect(scene).toHaveAttribute("data-kept", "9,8,7");
  await expect(page.getByTestId("topk-top")).toHaveText("7");
  await go(5);
  await expect(scene).toHaveAttribute("data-kept", "9,8,7");
  await go(6);
  await expect(scene).toHaveAttribute("data-kept", "30,27,25,22");
  await expect(scene).toHaveAttribute("data-dropped", "6");
  await go(7);
  await expect(page.getByTestId("topk-work")).toHaveText("3, 0");
  await go(8);
  await expect(scene).toHaveAttribute("data-kept", "5,2,1");
  await go(9);
  await expect(page.getByTestId("tray-counts")).toBeVisible();
  await expect(page.getByTestId("topk-kept")).toHaveText("Α4 Β3");
  await go(10);
  await expect(scene).toHaveAttribute("data-result", "9,8,7");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-heap", /^1/);
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("top-k: labs, own stream, smallest, big streams, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/top-k/playground/");
  const lab = page.getByTestId("stream-lab");
  const scene = lab.getByTestId("stream-topk");
  await expect(scene).toHaveAttribute("data-kept", "9,8,7");
  await lab.getByRole("button", { name: "αύξουσα" }).click();
  await expect(lab.getByTestId("stream-verdict")).toContainText("Πετάχτηκαν αμέσως 0");
  await lab.getByRole("button", { name: "μικρότερα" }).click();
  await expect(scene).toHaveAttribute("data-kept", "3,2,1");
  await lab.getByRole("button", { name: "5", exact: true }).click();
  await expect(scene).toHaveAttribute("data-kept", "5,4,3,2,1");
  await lab.getByTestId("stream-input").fill("1, x");
  await expect(lab.getByTestId("stream-verdict")).toContainText("ακέραιοι");
  const big = page.getByTestId("big-lab");
  await big.getByRole("button", { name: "1.000", exact: true }).click();
  await big.getByRole("button", { name: "φθίνουσα" }).click();
  await expect(big.getByTestId("big-entered")).toHaveText("0");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Παραλλαγές" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("top-k: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/top-k/#step-6");
  await expect(page.getByTestId("topk-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("median-of-a-stream: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/median-of-a-stream/#step-1");
  const scene = page.getByTestId("median-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-median", "5");
  await go(2);
  await expect(scene).toHaveAttribute("data-low", "2");
  await expect(scene).toHaveAttribute("data-high", "5");
  await expect(page.getByTestId("med-median")).toHaveText("3,5");
  await go(3);
  await expect(scene).toHaveAttribute("data-sizes", "1,2");
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(page.locator(".code-block .line.is-active")).toBeVisible();
  await go(6);
  await expect(scene).toHaveAttribute("data-median", "6");
  await expect(scene).toHaveAttribute("data-sorted", "1,2,5,7,8,9");
  await expect(page.getByTestId("med-medians")).toHaveText("5 · 3,5 · 5 · 3,5 · 5 · 6");
  await go(7);
  await expect(page.getByTestId("med-median")).toHaveText("11,5");
  await go(8);
  await expect(scene).toHaveAttribute("data-wrong", "true");
  await expect(page.getByTestId("med-truth")).toHaveText("6");
  await go(9);
  await expect(scene).toHaveAttribute("data-sizes", "1,5");
  await go(10);
  await expect(scene).toHaveAttribute("data-median", "120");
  await expect(scene).toHaveAttribute("data-sizes", "6,2");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-heaps", /^1/);
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("median-of-a-stream: labs, own stream, percentiles, big streams, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/median-of-a-stream/playground/");
  const lab = page.getByTestId("median-lab");
  const scene = lab.getByTestId("median-lab-scene");
  await expect(scene).toHaveAttribute("data-median", "6");
  await lab.getByRole("button", { name: "αύξουσα" }).click();
  await expect(lab.getByTestId("median-verdict")).toContainText(
    "Διάμεσος: 6,5. Με ταξινόμηση: 6,5 ✓",
  );
  await lab.getByRole("button", { name: "p90" }).click();
  await expect(scene).toHaveAttribute("data-median", "11");
  await lab.getByTestId("median-input").fill("1, x");
  await expect(lab.getByTestId("median-verdict")).toContainText("ακέραιοι");
  const big = page.getByTestId("big-median-lab");
  await big.getByRole("button", { name: "1.000", exact: true }).click();
  await big.getByRole("button", { name: "φθίνουσα" }).click();
  await expect(big.getByTestId("big-answer")).toContainText("✓");
  await expect(big.getByTestId("big-shifts")).toHaveText("499,5");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Εκατοστημόρια" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("median-of-a-stream: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/median-of-a-stream/#step-7");
  await expect(page.getByTestId("median-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("heap-sort: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/heap-sort/#step-1");
  const scene = page.getByTestId("sort-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-array", "9,8,7,4,2,1,5");
  await expect(scene).toHaveAttribute("data-end", "7");
  await go(2);
  await expect(scene).toHaveAttribute("data-end", "6");
  await expect(scene).toHaveAttribute("data-sorted", "9");
  await expect(page.getByTestId("fence-array")).toHaveAttribute("data-at", "6");
  await go(3);
  await expect(scene).toHaveAttribute("data-array", "8,5,7,4,2,1,9");
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(page.locator(".code-block .line.is-active")).toBeVisible();
  await go(5);
  await expect(scene).toHaveAttribute("data-array", "1,2,4,5,7,8,9");
  await expect(scene).toHaveAttribute("data-end", "0");
  await expect(page.getByTestId("sort-compares")).toHaveText("20");
  await go(7);
  await expect(scene).toHaveAttribute("data-stale", "2,6");
  await expect(scene).toHaveAttribute("data-answer", "false");
  await go(8);
  await expect(page.getByTestId("sort-sorted")).toContainText("5β 5α");
  await go(10);
  await expect(scene).toHaveAttribute("data-sorted", "13,14,15");
  await expect(scene).toHaveAttribute("data-end", "12");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-heap", /^20/);
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("heap-sort: labs, own array, falling order, top 3, big arrays, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/heap-sort/playground/");
  const lab = page.getByTestId("sort-lab");
  const scene = lab.getByTestId("sort-lab-scene");
  await expect(scene).toHaveAttribute("data-array", "1,2,4,5,7,8,9");
  await expect(lab.getByTestId("sort-verdict")).toContainText("ίδιο ✓");
  await lab.getByRole("button", { name: "με ίσες" }).click();
  await expect(lab.getByTestId("sort-verdict")).toContainText("άλλαξαν σειρά");
  await lab.getByRole("button", { name: "φθίνουσα (min-heap)" }).click();
  await expect(scene).toHaveAttribute("data-array", "7,7,5,3,3,3,1");
  await lab.getByRole("button", { name: "μόνο τα 3 μεγαλύτερα" }).click();
  await expect(scene).toHaveAttribute("data-sorted", "5,7,7");
  await lab.getByTestId("sort-input").fill("1, x");
  await expect(lab.getByTestId("sort-verdict")).toContainText("ακέραιοι");
  const big = page.getByTestId("big-sort-lab");
  await big.getByRole("button", { name: "1.000", exact: true }).click();
  await big.getByRole("button", { name: "αύξουσα" }).click();
  await expect(big.getByTestId("big-ok")).toContainText("✓");
  await expect(big.getByTestId("big-log")).toHaveText("10,0");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Ο φράχτης" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("heap-sort: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/heap-sort/#step-6");
  await expect(page.getByTestId("sort-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("graph-representation: every step on the stage, code and panel in step", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/graph-representation/#step-1");
  const scene = page.getByTestId("rep-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-nodes", "A,B,C,D,E,F");
  await expect(scene).toHaveAttribute("data-entries", "0");
  await go(2);
  await expect(scene).toHaveAttribute("data-edges", "6");
  await expect(scene).toHaveAttribute("data-entries", "12");
  await expect(page.getByTestId("rep-store")).toContainText("18 κελιά");
  await go(3);
  await expect(scene).toHaveAttribute("data-at", "B");
  await expect(scene).toHaveAttribute("data-found", "A,D,E");
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(page.locator(".code-block .line.is-active")).toBeVisible();
  await go(5);
  await expect(scene).toHaveAttribute("data-store", "matrix");
  await expect(scene).toHaveAttribute("data-cell", "C:3");
  await expect(scene).toHaveAttribute("data-answer", "false");
  await expect(page.getByTestId("col-D")).toHaveAttribute("data-hot", "true");
  await go(6);
  await expect(page.getByTestId("rep-reads")).toHaveText("6");
  await go(8);
  await expect(scene).toHaveAttribute("data-missing", "6");
  await expect(page.getByTestId("cell-D-0")).toHaveAttribute("data-missing", "true");
  await go(9);
  await expect(scene).toHaveAttribute("data-directed", "true");
  await expect(scene).toHaveAttribute("data-found", "D,E");
  await expect(page.getByTestId("arrow-A-B")).toBeVisible();
  await go(10);
  await expect(page.getByTestId("weight-A-B")).toContainText("4");
  await expect(page.getByTestId("cell-B-2")).toHaveAttribute("data-role", "found");
  await go(11);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-matrix", "120");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("graph-representation: labs, own graph, matrix, weights, big graphs, tabs", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/learn/graph-representation/playground/");
  const lab = page.getByTestId("graph-lab");
  const scene = lab.getByTestId("graph-lab-scene");
  await expect(lab.getByTestId("graph-verdict")).toContainText("Λίστα: 18 κελιά");
  await expect(scene).toHaveAttribute("data-found", "A,D,E");
  await lab.getByRole("button", { name: "πίνακας γειτνίασης" }).click();
  await expect(scene).toHaveAttribute("data-store", "matrix");
  await lab.getByRole("button", { name: "υπάρχει u–v;" }).click();
  await expect(scene).toHaveAttribute("data-answer", "false");
  await lab.getByRole("button", { name: "με βάρη" }).click();
  await lab.getByRole("button", { name: "φθηνότερη ακμή του u" }).click();
  await expect(scene).toHaveAttribute("data-found", "E");
  await lab.getByTestId("graph-input").fill("A-A");
  await expect(lab.getByTestId("graph-verdict")).toContainText("εαυτό");
  const big = page.getByTestId("big-graph-lab");
  await big.getByRole("button", { name: "100", exact: true }).click();
  await expect(big.getByTestId("big-source")).toContainText("2E ✓");
  await big.getByRole("button", { name: "1.000.000" }).click();
  await expect(big.getByTestId("big-source")).toContainText("τύπο");
  await expect(big.getByTestId("big-cells")).toContainText("1.000.000.000.000");
  await page.getByTestId("tab-theory").click();
  await expect(page.getByRole("heading", { name: "Η λίστα γειτνίασης" })).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("graph-representation: mobile stage without overflow @mobile", async ({ page }) => {
  await page.goto("/learn/graph-representation/#step-5");
  await expect(page.getByTestId("rep-scene")).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("breadth-first-search: rings, queue, path, traps, weights, grid, cost", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/breadth-first-search/#step-1");
  const scene = page.getByTestId("bfs-scene");
  const go = (n: number) => page.getByTestId(`timeline-node-${n}`).click();
  await expect(scene).toHaveAttribute("data-dist", "0,1,1,2,2,2");
  await expect(scene).toHaveAttribute("data-rings", "3");
  await go(2);
  await expect(scene).toHaveAttribute("data-queue", "B,C");
  await go(3);
  await expect(scene).toHaveAttribute("data-queue", "C,D,E");
  await expect(scene).toHaveAttribute("data-at", "B");
  await page.getByRole("button", { name: "Προηγούμενη πράξη" }).click();
  await expect(scene).toHaveAttribute("data-queue", "C,D");
  await expect(page.locator(".code-block .line.is-active")).toBeVisible();
  await go(5);
  await expect(scene).toHaveAttribute("data-queue", "");
  await expect(scene).toHaveAttribute("data-order", "A,B,C,D,E,F");
  await expect(page.getByTestId("edge-E-F")).toHaveAttribute("data-tone", "dim");
  await go(6);
  await expect(page.getByTestId("shelf-route")).toHaveAttribute("data-items", "A,C,F");
  await go(7);
  await expect(page.getByTestId("bfs-counts")).toContainText("7 είσοδοι");
  await go(8);
  await expect(scene).toHaveAttribute("data-wrong", "E");
  await expect(page.getByTestId("badge-E")).toHaveText("3");
  await go(9);
  await expect(scene).toHaveAttribute("data-dist", "-1,0,-1,1,1,-1");
  await go(10);
  await expect(page.getByTestId("shelf-cost-0")).toHaveAttribute("data-items", "2,9,11");
  await expect(page.getByTestId("shelf-cost-1")).toHaveAttribute("data-items", "4,3,1,8");
  await go(11);
  await expect(page.getByTestId("wave-grid")).toHaveAttribute("data-target", "15");
  await go(12);
  await expect(page.getByTestId("cost-scene")).toHaveAttribute("data-matrix", "40");
  for (const id of ["stage", "step-panel", "timeline"]) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.y + box.height, id).toBeLessThanOrEqual(901);
  }
  expect(errors).toEqual([]);
});

test("breadth-first-search: labs, own graph, walls, big rings, tabs", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/breadth-first-search/playground/");
  const lab = page.getByTestId("bfs-lab");
  const scene = lab.getByTestId("bfs-lab-scene");
  await expect(scene).toHaveAttribute("data-dist", "0,1,1,2,2,2");
  await lab.getByRole("button", { name: "στοίβα", exact: true }).click();
  await expect(scene).toHaveAttribute("data-wrong", "E");
  await lab.getByRole("button", { name: "αργό σημάδι" }).click();
  await expect(lab.getByTestId("bfs-verdict")).toContainText("Είσοδοι στην ουρά: 7");
  await lab.getByRole("button", { name: "ουρά (BFS)" }).click();
  await lab.getByRole("button", { name: "δεύτερη αφετηρία F" }).click();
  await expect(scene).toHaveAttribute("data-dist", "0,1,1,2,1,0");
  await lab.getByRole("button", { name: "δύο κομμάτια" }).click();
  await lab.getByRole("button", { name: "διαδρομή ως τον t" }).click();
  await expect(lab.getByTestId("bfs-verdict")).toContainText("δεν βρίσκεται");
  await lab.getByTestId("bfs-input").fill("A-A");
  await expect(lab.getByTestId("bfs-verdict")).toContainText("εαυτό");

  const grid = page.getByTestId("grid-lab");
  const tiles = grid.getByTestId("grid-lab-scene");
  await expect(tiles).toHaveAttribute("data-target", "15");
  await grid.getByRole("button", { name: "ανοιχτό" }).click();
  await expect(tiles).toHaveAttribute("data-target", "9");
  await grid.getByTestId("tile-34").click();
  await expect(tiles).toHaveAttribute("data-target", "11");
  await grid.getByRole("button", { name: "κλειστός στόχος" }).click();
  await expect(tiles).toHaveAttribute("data-target", "-1");
  await expect(grid.getByTestId("grid-message")).toContainText("χωρίς να βρεθεί");

  const rings = page.getByTestId("rings-lab");
  await rings.getByRole("button", { name: "100.000", exact: true }).click();
  await expect(rings.getByTestId("rings-list")).toContainText("απόσταση 3");
  await rings.getByRole("button", { name: "1.000.000" }).click();
  await rings.getByRole("button", { name: "50", exact: true }).click();
  await expect(rings.getByTestId("rings-verdict")).toContainText("πολύ για τον browser");
  await page.getByTestId("tab-theory").click();
  await expect(
    page.getByRole("heading", { name: "Γιατί βγαίνουν σωστές οι αποστάσεις" }),
  ).toBeVisible();
  await page.getByTestId("tab-practice").click();
  await expect(page.getByRole("heading", { name: "Πρόβλεψη" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("breadth-first-search: mobile stage without overflow @mobile", async ({ page }) => {
  for (const [step, id] of [
    [3, "bfs-scene"],
    [11, "wave-grid"],
  ] as const) {
    await page.goto("about:blank");
    await page.goto(`/learn/breadth-first-search/#step-${step}`);
    await expect(page.getByTestId(id)).toBeInViewport();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

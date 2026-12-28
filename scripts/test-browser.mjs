import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const data = JSON.parse(await readFile(new URL("../src/data/spider.json", import.meta.url), "utf8"));
const origin = process.env.BASE_URL || "http://localhost:3002";
const total = data.innovations.length;
const browser = await chromium.launch();
const failures = [];

async function checkWidth(page) {
  // The page clips its overflow, so measure the content instead of the scroll width.
  const wide = await page.evaluate(() => {
    const clipped = (el) => {
      for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
        if (getComputedStyle(box).overflowX !== "visible") return true;
      }
      return false;
    };
    return [...document.body.querySelectorAll("*")]
      .filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !clipped(el))
      .map((el) => el.tagName + "." + el.getAttribute("class"));
  });
  assert.deepEqual(wide, [], page.url() + " melebar melebihi layar");
}

async function checkSite(width) {
  const phone = width === 390;
  const page = await browser.newPage({
    baseURL: origin,
    viewport: { width, height: phone ? 844 : 950 },
    hasTouch: phone,
  });
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", (r) => {
    if (r.status() >= 400) failures.push(r.status() + " " + r.url());
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const skip = page.getByRole("button", { name: "Lewati" });
  assert.ok(await skip.isVisible());
  assert.ok(await page.getByText(`Menghubungkan ${total} inovasi`).isVisible());
  if (phone) await skip.tap();
  await skip.waitFor({ state: "hidden", timeout: 6000 });
  const nav = page.getByRole("navigation", { name: "Navigasi utama" });
  const menu = page.getByRole("button", { name: "Buka menu" });
  const rows = page.locator("tbody tr");
  if (phone) {
    assert.equal(await nav.isVisible(), false);
    await menu.tap();
    assert.equal(await page.getByRole("button", { name: "Tutup menu" }).getAttribute("aria-expanded"), "true");
  }
  assert.equal(await nav.getByRole("link", { name: "Login" }).getAttribute("href"), "/auth");
  if (phone) {
    await page.keyboard.press("Escape");
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    assert.ok(await menu.evaluate((button) => button === document.activeElement));
  }

  // The relief draws, or its still picture takes over.
  await page.waitForFunction(() => {
    const canvas = document.querySelector("canvas");
    return document.querySelector("[role=img] picture") || (canvas && getComputedStyle(canvas).opacity === "1");
  }, null, { timeout: 20000 });

  for (const w of phone ? [320, 360, 640, 768, 390] : [1024, 1280, 1920, 1440]) {
    await page.setViewportSize({ width: w, height: page.viewportSize().height });
    await checkWidth(page);
    assert.equal(await menu.isVisible(), w < 768);
    assert.equal(await nav.isVisible(), w >= 768);
    if (w < 768) {
      await menu.tap();
      await nav.waitFor();
      await checkWidth(page);
      await page.touchscreen.tap(10, 400);
      await nav.waitFor({ state: "hidden" });
    }
  }

  // The list opens short, and a search looks through all of it.
  assert.equal(await rows.count(), 10);
  const search = page.getByRole("searchbox", { name: "Cari inovasi atau OPD" });
  const last = data.innovations.at(-1).name;
  await search.fill(last);
  await page.locator("tbody").getByRole("link", { name: last, exact: true }).waitFor();
  await search.fill("tidak ada inovasi ini");
  await page.getByText("Tidak ada inovasi yang cocok.").waitFor();
  await search.fill("");
  await page.getByRole("button", { name: `Tampilkan semua ${total} inovasi` }).click();
  assert.equal(await rows.count(), total);
  const top = rows.first().locator("td");
  const name = await top.nth(1).innerText();
  const score = await top.nth(2).innerText();
  const href = await top.nth(1).locator("a").getAttribute("href");

  // The status buttons add up to the full list, and the address keeps the choice.
  await page.goto("/ranking");
  await page.getByRole("heading", { name: "Ranking Inovasi", exact: true }).waitFor();
  assert.equal(await rows.count(), total);
  await checkWidth(page);
  let sum = 0;
  for (const status of ["Sangat Inovatif", "Inovatif", "Kurang Inovatif"]) {
    await page.getByRole("button", { name: new RegExp(`^${status} \\(`) }).click();
    sum += await rows.count();
  }
  assert.equal(sum, total);
  await page.waitForURL("**/ranking?status=destructive");
  await page.reload();
  assert.ok(await rows.count() < total);
  await page.getByRole("button", { name: /^Semua/ }).click();

  await rows.first().getByRole("link", { name, exact: true }).click();
  await page.waitForURL("**" + href);
  await page.getByRole("heading", { name, exact: true }).waitFor();
  assert.equal(await rows.count(), data.indicators.length);
  assert.equal(await rows.evaluateAll((list) =>
    list.reduce((all, row) => all + Number(row.cells[5].textContent), 0)), Number(score));
  await checkWidth(page);
  const evidence = data.assessments.filter((a) =>
    "/innovation/" + a.innovationId === href && a.evidence.startsWith("https://"));
  const links = await page.locator("tbody a").evaluateAll((items) => items.map((a) => a.href));
  // Evidence may live in another project's "bukti" bucket. Compare its path there.
  const bucketPath = (url) => url.replace(/^https:\/\/\w+\.supabase\.co\/storage\/v1\/object\/public\/bukti\//, "");
  assert.deepEqual(links.map(bucketPath), evidence.map((a) => bucketPath(a.evidence)));

  await page.getByRole("link", { name: "Kembali ke Dashboard" }).click();
  await page.waitForURL(origin + "/");
  await page.getByRole("searchbox", { name: "Cari inovasi", exact: true }).fill(name);
  assert.equal(await skip.count(), 0);
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  await page.waitForURL("**/ranking?q=*");
  await page.locator("tbody").getByRole("link", { name, exact: true }).waitFor();

  if (phone) await menu.tap();
  await nav.getByRole("link", { name: "Insight" }).click();
  await page.waitForURL("**/insight");
  assert.equal(await nav.isVisible(), !phone);
  const chart = page.getByRole("slider", { name: "Pilih inovasi pada grafik skor" });
  assert.equal(await chart.locator("[data-grow]").count(), total);
  const readout = page.locator("[data-readout]");
  assert.ok((await readout.innerText()).includes(name));
  await chart.focus();
  await page.keyboard.press("End");
  assert.ok((await readout.innerText()).includes(`Peringkat ${total}`));
  const box = await chart.boundingBox();
  await chart[phone ? "tap" : "hover"]({ position: { x: 1, y: box.height - 5 } });
  assert.ok((await readout.innerText()).includes(`${score} dari`));
  const matrix = page.getByRole("img", { name: /^Matriks nilai/ });
  await matrix.scrollIntoViewIfNeeded();
  await matrix[phone ? "tap" : "hover"]({ position: { x: 2, y: 5 } });
  await page.getByText(`${name}, ${data.indicators[0].name}: nilai`).waitFor();
  await checkWidth(page);

  await page.goto("/innovation/99999");
  await page.getByText("Inovasi tidak ditemukan").waitFor();
  await page.goto("/admin");
  await page.waitForURL("**/auth");
  await page.getByRole("heading", { name: "Login Admin" }).waitFor();
  await checkWidth(page);
  console.log(`Navigasi, relief, pencarian, grafik, detail, bukti dan halaman login lulus pada ${width}px.`);
  await page.close();
}

// Scripts off or motion reduced must not hide any content.
async function checkStill() {
  for (const options of [{ javaScriptEnabled: false }, { reducedMotion: "reduce" }]) {
    const page = await browser.newPage({ baseURL: origin, viewport: { width: 360, height: 780 }, ...options });
    for (const path of ["/", "/insight"]) {
      await page.goto(path);
      assert.ok(await page.locator("h1").isVisible(), path);
      assert.equal(await page.getByRole("button", { name: "Lewati" }).isVisible(), false);
      if (options.javaScriptEnabled === false) {
        assert.ok(await page.getByRole("navigation", { name: "Navigasi utama" }).isVisible());
      }
      if (options.reducedMotion) {
        assert.equal(await page.locator("[data-grow]").first().evaluate((el) => getComputedStyle(el).transform), "none");
      }
    }
    await page.close();
  }
  console.log("Isi tetap terlihat tanpa skrip dan tanpa animasi.");
}

try {
  await Promise.all([checkSite(1440), checkSite(390), checkStill()]);
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

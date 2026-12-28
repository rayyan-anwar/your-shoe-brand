import { expect, test } from "@playwright/test";
test("home page shows the rotating footwear tiles and working catalogue navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop footwear at VAYRO");
  await expect(page.getByRole("navigation", { name: "Shop categories" })).toBeVisible();
  await expect(page.getByRole("region", { name: "VAYRO featured footwear tiles" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Browse complete catalogue/ })).toBeVisible();
  const tiles = page.locator(".vayro-tile");
  if (await tiles.count()) {
    await expect(tiles.first()).toBeVisible();
    await tiles.first().click();
    await expect(page).toHaveURL(/\/products\//);
  } else {
    await page.getByRole("link", { name: /Browse complete catalogue/ }).click();
    await expect(page).toHaveURL(/\/products/);
  }
});
test("signed-out visitors are sent to sign in for private areas", async ({ page }) => {
  await page.goto("/admin"); await expect(page).toHaveURL(/\/login\?next=%2Fadmin/); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
});
test("contact form shows server validation messages", async ({ page }) => {
  await page.goto("/contact"); await page.getByRole("button", { name: "Send enquiry" }).click(); await expect(page.getByRole("alert").first()).toBeVisible();
});
test("analytics asks first and loads nothing before consent", async ({ page }) => {
  const gtag: string[] = []; page.on("request", (r) => { if (r.url().includes("googletagmanager")) gtag.push(r.url()); });
  await page.goto("/"); await expect(page.getByRole("dialog", { name: "Cookies and analytics" })).toBeVisible(); expect(gtag).toHaveLength(0);
  await page.getByRole("button", { name: "Reject analytics" }).click(); await expect(page.getByRole("dialog")).toBeHidden(); await page.reload(); await expect(page.getByRole("dialog")).toBeHidden(); expect(gtag).toHaveLength(0);
});
test("reduced motion keeps content visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "VAYRO featured footwear tiles" })).toBeVisible();
});

test("mobile navigation and footer destinations stay reachable without page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav).toBeVisible();
  const links = nav.getByRole("link");
  for (let i = 0; i < await links.count(); i++) {
    const link = links.nth(i);
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(0);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  const footer = page.locator(".vayro-footer");
  await footer.scrollIntoViewIfNeeded();
  await expect(footer.getByRole("link", { name: "Privacy policy" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Shipping policy" })).toBeVisible();
});

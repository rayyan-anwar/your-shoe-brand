import { expect, test } from "@playwright/test";

test("home page shows the static footwear discovery and working catalogue navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your next pair.");
  await expect(page.getByRole("navigation", { name: "Shop navigation" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Shop navigation" }).getByRole("link")).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "Shop by category" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "VAYRO footwear discovery" })).toBeVisible();
  const browse = page.getByRole("link", { name: /Browse complete catalogue/ });
  await expect(browse).toBeVisible();
  const tiles = page.locator(".vayro-tile");
  if (await tiles.count()) {
    await expect(tiles.first()).toBeVisible();
    await tiles.first().click();
    await expect.poll(() => page.url()).toContain("/products/");
  } else {
    await browse.click();
    await expect.poll(() => page.url()).toContain("/products");
  }
});

test("signed-out visitors are sent to the updated customer sign-in page for private areas", async ({ page }) => {
  await page.goto("/admin");
  await expect.poll(() => page.url()).toContain("/login?next=%2Fadmin");
  await expect(page.getByRole("heading", { level: 2, name: "Welcome back." })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Seller" })).toBeVisible();
});

test("contact form shows server validation messages", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
});

test("analytics asks first and loads nothing before consent", async ({ page }) => {
  const gtag: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("googletagmanager")) gtag.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Cookies and analytics" })).toBeVisible();
  expect(gtag).toHaveLength(0);
  await page.getByRole("button", { name: "Reject analytics" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.reload();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(gtag).toHaveLength(0);
});

test("reduced motion keeps content visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "VAYRO footwear discovery" })).toBeVisible();
});

test("homepage remains within a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width + 1);
});

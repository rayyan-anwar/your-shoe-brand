import { expect, test } from "@playwright/test";
test("home page shows the static footwear discovery and working catalogue navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your next pair.");
  await expect(page.getByRole("navigation", { name: "Shop categories" })).toBeVisible();
  await expect(page.getByRole("region", { name: "VAYRO footwear discovery" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Browse complete catalogue/ })).toBeVisible();
  const tiles = page.locator(".vayro-tile");
  if (await tiles.count()) {
    await expect(tiles.first()).toBeVisible();
    await tiles.first().click();
    await expect(page).toHaveURL(/\\/products\\//);
  } else {
    await page.getByRole("link", { name: /Browse complete catalogue/ }).click();
    await expect(page).toHaveURL(/\\/products/);
  }
});
test("signed-out visitors are sent to the updated customer sign-in page for private areas", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\\/login\\?next=%2Fadmin/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back.");
  await expect(page.getByRole("link", { name: "Seller sign in" })).toBeVisible();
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
  await expect(page.getByRole("region", { name: "VAYRO footwear discovery" })).toBeVisible();
});

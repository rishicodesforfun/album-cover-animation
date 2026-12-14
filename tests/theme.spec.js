import { expect, test } from "@playwright/test";

test("follows the system theme and remembers an explicit choice", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("./");
  const html = page.locator("html");
  const toggle = page.getByRole("button", { name: "Paper theme" });
  await expect(html).toHaveAttribute("data-theme", "paper");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(html).toHaveAttribute("data-theme", "ink");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Try a sample cover" }).click();
  await toggle.click();
  await expect(html).toHaveAttribute("data-theme", "paper");
});

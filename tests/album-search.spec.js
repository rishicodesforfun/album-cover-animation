import { test, expect } from "@playwright/test";
import { groupEditions } from "../src/search/rank.js";
import { AppleLimiter, RateLimit } from "../src/search/limiter.js";
import { config } from "../src/search/config.js";

import { albumRoutes } from "./fixtures/albums.js";

test("ranking prefers album titles and groups editions stably", () => {
  const rows = [
    { title: "Evening Sky - Single", artist: "Fixture", art100: "1" },
    { title: "After Dark", artist: "Evening Sky", art100: "2" },
    { title: "Evening Sky", artist: "Fixture", art100: "3" },
    { title: "Evening Sky (Deluxe Edition)", artist: "Fixture", art100: "4" },
  ];
  const grouped = groupEditions(rows, "evening sky");
  expect(grouped.map((row) => row.title)).toEqual([
    "Evening Sky",
    "After Dark",
  ]);
  expect(grouped[0].editions).toHaveLength(2);
});

test("typeahead leaves six explicit Apple requests available", () => {
  const limiter = new AppleLimiter();
  for (let i = 0; i < config.TYPEAHEAD_CAP; i++) limiter.take("typeahead", i);
  expect(() => limiter.take("typeahead", 20)).toThrow(
    new RateLimit("explicit"),
  );
  for (let i = 0; i < config.RESERVED_CALLS; i++)
    limiter.take("explicit", 21 + i);
  expect(() => limiter.take("explicit", 29)).toThrow(RateLimit);
  expect(() => limiter.take("typeahead", config.WINDOW_MS + 40)).not.toThrow();
});

test("combobox and edition picker work by keyboard", async ({ page }) => {
  await albumRoutes(page);
  await page.goto("./");
  const search = page.locator(".hero").getByRole("combobox");
  await search.fill("Evening");
  await expect(page.getByRole("option")).toHaveCount(1);
  await search.press("ArrowDown");
  await expect(search).toHaveAttribute("aria-activedescendant", /-0$/);
  await search.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Choose artwork" }),
  ).toBeVisible();
  const deluxe = page.getByRole("button", {
    name: "Evening Sky (Deluxe Edition)",
  });
  await page.getByRole("button", { name: "Evening Sky", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(deluxe).toHaveAttribute("aria-pressed", "true");
  const animate = page.getByRole("button", { name: "Use this photo" });
  await expect(animate).toBeEnabled();
  await animate.press("Enter");
  await page.getByRole("button", { name: "Animate photo" }).click();
  await expect(page.locator("#preview")).toBeVisible();
});

for (const state of ["empty", "offline", "limited"]) {
  test(`album search shows the ${state} state`, async ({ page }) => {
    await albumRoutes(page, []);
    if (state !== "empty")
      await page.route("https://itunes.apple.com/search?**", (route) =>
        state === "offline"
          ? route.abort("internetdisconnected")
          : route.fulfill({
              status: 429,
              headers: { "access-control-allow-origin": "*" },
            }),
      );
    await page.goto("./");
    await page.locator(".hero").getByRole("combobox").fill("No matches here");
    await expect(page.locator(".hero .album-status")).toContainText(
      {
        empty: "Nothing found",
        offline: "Check your connection",
        limited: "Search limit reached",
      }[state],
    );
    await expect(
      page
        .locator(".hero")
        .getByRole("button", { name: "Upload", exact: true }),
    ).toBeVisible();
  });
}

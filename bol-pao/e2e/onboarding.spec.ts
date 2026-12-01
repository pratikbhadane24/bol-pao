import { expect, queueTranscripts, test } from "./fixtures";

test("a parent adds a child by voice and lands on the child's page", async ({ page }) => {
  await queueTranscripts(["yes", "Kabir, four years", "yes", "yes", "no", "no"]);
  await page.goto("/");
  await page.getByRole("link", { name: "Add a child" }).click();
  await page.getByRole("button", { name: "Tap and start talking" }).click();
  await expect(page).toHaveURL(/\/p\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: /Kabir/ })).toBeVisible();
});

test("declining consent returns home without creating anyone", async ({ page }) => {
  await queueTranscripts(["no"]);
  await page.goto("/onboard?kind=child");
  await page.getByRole("button", { name: "Tap and start talking" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });
});

test("the parent can answer by tapping when the mic hears nothing", async ({ page }) => {
  await queueTranscripts(["", "", ""]);
  await page.goto("/onboard?kind=child");
  await page.getByRole("button", { name: "Tap and start talking" }).click();
  await expect(page.getByRole("button", { name: "Tap to speak again" })).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.getByText("What is your child's name and age?")).toBeVisible();
});

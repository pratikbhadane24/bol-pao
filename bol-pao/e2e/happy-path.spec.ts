import { expect, queueTranscripts, test } from "./fixtures";

test.setTimeout(240_000);

test("onboard, screen, play, see progress, therapist view, delete", async ({ page, request }) => {
  await queueTranscripts(["yes", "Neel, three", "yes", "yes", "no", "no"]);
  await page.goto("/onboard?kind=child");
  await page.getByRole("button", { name: "Tap and start talking" }).click();
  await expect(page.getByRole("heading", { name: "Neel" })).toBeVisible({ timeout: 60_000 });
  const id = page.url().split("/p/")[1];

  await queueTranscripts(["ball", "tat", "dog", "tup", "banana", "tar", "fish", "mama", "water", "soo"]);
  await page.getByRole("link", { name: "Speech check (2 minutes)" }).click();
  await page.getByRole("button", { name: "Start the speech check" }).click();
  await expect(page.getByText(/Neel needs a little practice with 'k'/)).toBeVisible({ timeout: 90_000 });

  await queueTranscripts(["cat"]);
  await page.getByRole("link", { name: "Play today's game" }).click();
  await page.getByRole("button", { name: "Start today's game" }).click();
  await expect(page.getByLabel("1 stars")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Stop for today" }).click();
  await page.getByRole("link", { name: "See progress" }).click({ timeout: 60_000 });
  await expect(page.getByLabel(/^k: week 1/)).toBeVisible();

  await page.goto("/therapist");
  await expect(page.locator(`a[href="/therapist/${id}"]`)).toHaveAttribute("data-colour", "amber");

  await queueTranscripts(["delete my data", "yes"]);
  await page.goto(`/p/${id}`);
  await page.getByRole("button", { name: "Tap and tell me what to do" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });
  expect((await request.get(`/api/profiles/${id}`)).status()).toBe(404);
});

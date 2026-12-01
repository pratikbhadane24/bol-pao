import { createProfile, expect, queueTranscripts, test } from "./fixtures";

test("a child earns a star after a tip and a second try", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Meera", ageYears: 4 });
  await queueTranscripts(["tat", "cat"]);
  await page.goto(`/p/${id}/play`);
  await page.getByRole("button", { name: "Start today's game" }).click();
  await expect(page.getByLabel("1 stars")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Stop for today" }).click();
  await expect(page.getByText("1 star today.")).toBeVisible({ timeout: 60_000 });
});

test("the speech check ends with a practise result naming the weak sounds", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Ishaan", ageYears: 3 });
  await queueTranscripts(["ball", "tat", "dog", "tup", "banana", "tar", "fish", "mama", "water", "soo"]);
  await page.goto(`/p/${id}/screen`);
  await page.getByRole("button", { name: "Start the speech check" }).click();
  await expect(page.getByText("Ishaan needs a little practice with 'k' and 'sh'. Let's play daily.")).toBeVisible({ timeout: 85_000 });
});

test("saying delete my data and yes removes the profile", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Temp", ageYears: 5 });
  await queueTranscripts(["delete my data", "yes"]);
  await page.goto(`/p/${id}`);
  await page.getByRole("button", { name: "Tap and tell me what to do" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });
  expect((await request.get(`/api/profiles/${id}`)).status()).toBe(404);
});

import { createProfile, expect, queueTranscripts, test } from "./fixtures";

test("a blocked microphone is explained out loud with a way to retry", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Anya", ageYears: 4 });
  await page.addInitScript(() => sessionStorage.setItem("denyMic", "1"));
  await page.goto(`/p/${id}/play`);
  await page.getByRole("button", { name: "Start today's game" }).click();
  await expect(page.getByText("Please allow the microphone so I can listen.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("tapping Yes while the app is still listening does not reuse the stale voice answer", async ({ page }) => {
  await queueTranscripts(["yes", "Aarav 3"]);
  await page.goto("/onboard?kind=child");
  await page.getByRole("button", { name: "Tap and start talking" }).click();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.getByText("Aarav, 3 years — is that right?")).toBeVisible({ timeout: 40_000 });
});

test("leaving a game stops the microphone loop", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Leo", ageYears: 5 });
  await queueTranscripts([]);
  await page.goto(`/p/${id}`);
  await page.getByRole("link", { name: "Play today's game" }).click();
  await page.getByRole("button", { name: "Start today's game" }).click();
  await expect(page.getByRole("status")).toHaveText(/Listening/, { timeout: 20_000 });
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Leo" })).toBeVisible();
  const late: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/attempts") || r.url().includes("/api/tts")) late.push(r.url());
  });
  await page.waitForTimeout(6_000);
  expect(late).toEqual([]);
});

test("a parent can delete data with a button when voice is not working", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Rohan", ageYears: 4 });
  await page.goto(`/p/${id}`);
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Delete all of Rohan's data" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });
  expect((await request.get(`/api/profiles/${id}`)).status()).toBe(404);
});

import { createProfile, expect, queueTranscripts, test } from "./fixtures";

test("a parent sets up a child in Hindi by voice", async ({ page, request }) => {
  await queueTranscripts(["हाँ", "मेरी बेटी का नाम मीरा है, चार साल", "हां जी", "हाँ", "नहीं", "नहीं"]);
  await page.goto("/");
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await page.getByRole("link", { name: "Add a child" }).click();
  await page.getByRole("button", { name: "Tap and start talking" }).click();
  await expect(page).toHaveURL(/\/p\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "मीरा" })).toBeVisible();
  const id = page.url().split("/").pop();
  expect((await (await request.get(`/api/profiles/${id}`)).json()).data).toMatchObject({ lang: "hi-IN", ageYears: 4 });
});

test("a Hindi-speaking child earns a star after a sound swap and a second try", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "मीरा", ageYears: 4, lang: "hi-IN" });
  await queueTranscripts(["तैला", "केला"]);
  await page.goto(`/p/${id}/play`);
  await page.getByRole("button", { name: "Start today's game" }).click();
  await expect(page.getByLabel("1 stars")).toBeVisible({ timeout: 60_000 });
});

test("saying 'English mein bolo' switches a Hindi family to English", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Kabir", ageYears: 5, lang: "hi-IN" });
  await queueTranscripts(["इंग्लिश में बोलो"]);
  await page.goto(`/p/${id}`);
  await page.getByRole("button", { name: "Tap and tell me what to do" }).click();
  await expect.poll(async () => (await (await request.get(`/api/profiles/${id}`)).json()).data.lang, { timeout: 30_000 }).toBe("en-IN");
});

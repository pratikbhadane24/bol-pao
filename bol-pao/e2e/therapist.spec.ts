import { createProfile, expect, queueTranscripts, test } from "./fixtures";

const ITEMS = [
  ["s-ball", "ball"],
  ["s-cat", "cat"],
  ["s-dog", "dog"],
  ["s-cup", "cup"],
  ["s-banana", "banana"],
  ["s-car", "car"],
] as const;

test("a therapist reviews an on-track check and the card turns green", async ({ page, request }) => {
  const id = await createProfile(request, { kind: "child", name: "Zoya", ageYears: 4 });
  const session = (await (await request.post("/api/sessions", { data: { profileId: id, type: "screening" } })).json()).data;
  await queueTranscripts(ITEMS.map(([, said]) => said));
  for (const [itemId] of ITEMS) {
    const res = await request.post("/api/attempts", {
      multipart: {
        audio: { name: "a.webm", mimeType: "audio/webm", buffer: Buffer.from("fake-audio") },
        profileId: id,
        sessionId: session.id,
        itemId,
        level: "word",
      },
    });
    expect(res.ok()).toBe(true);
  }
  await request.post(`/api/sessions/${session.id}/end`, { data: {} });
  const screening = (await (await request.post("/api/screenings", { data: { profileId: id, sessionId: session.id } })).json()).data;
  expect(screening.result).toBe("on_track");

  await page.goto("/therapist");
  const card = page.locator(`a[href="/therapist/${id}"]`);
  await expect(card).toHaveAttribute("data-colour", "amber");
  await card.click();
  await page.getByLabel("Note for the family").fill("Lovely progress, keep going.");
  await page.getByRole("button", { name: "Mark reviewed" }).click();
  await expect(page.getByText("Reviewed. Your note: Lovely progress, keep going.")).toBeVisible();

  await page.goto("/therapist");
  await expect(card).toHaveAttribute("data-colour", "green");
  await page.goto(`/p/${id}`);
  await expect(page.getByText("Lovely progress, keep going.")).toBeVisible();
});

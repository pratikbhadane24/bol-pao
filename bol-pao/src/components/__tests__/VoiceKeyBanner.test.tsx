import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoiceKeyBanner } from "@/components/VoiceKeyBanner";

const health = (voiceReady: boolean) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true, data: { voiceReady }, error: null }))));

describe("VoiceKeyBanner", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("tells the user the voice key is not set when the server has no SARVAM_API_KEY", async () => {
    health(false);
    render(<VoiceKeyBanner />);
    expect(await screen.findByRole("status")).toHaveTextContent("Voice key not set");
    expect(screen.getByRole("status")).toHaveTextContent("SARVAM_API_KEY");
  });

  it("shows nothing when voice is ready", async () => {
    health(true);
    const { container } = render(<VoiceKeyBanner />);
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });
});

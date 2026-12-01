import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnimatedEmoji, codepointToChar } from "@/components/AnimatedEmoji";

describe("AnimatedEmoji", () => {
  it("renders the noto animated gif with the label as alt text", () => {
    render(<AnimatedEmoji code="1f415" label="dog" />);
    const img = screen.getByRole("img", { name: "dog" });
    expect(img).toHaveAttribute("src", "https://fonts.gstatic.com/s/e/notoemoji/latest/1f415/512.gif");
  });

  it("offers the webp source first", () => {
    const { container } = render(<AnimatedEmoji code="1f415" label="dog" />);
    expect(container.querySelector("source")).toHaveAttribute(
      "srcset",
      "https://fonts.gstatic.com/s/e/notoemoji/latest/1f415/512.webp",
    );
  });

  it("falls back to the static emoji character when the image fails", () => {
    render(<AnimatedEmoji code="1f415" label="dog" />);
    fireEvent.error(screen.getByRole("img", { name: "dog" }));
    expect(screen.getByRole("img", { name: "dog" })).toHaveTextContent("🐕");
  });

  it("converts joined codepoints", () => {
    expect(codepointToChar("1f469_200d_1f373")).toBe("👩‍🍳");
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListenBubble } from "@/components/ListenBubble";
import { StarBurst } from "@/features/practice/StarBurst";

describe("ListenBubble", () => {
  it("is tappable only when idle", () => {
    const onTap = vi.fn();
    const { rerender } = render(<ListenBubble state="idle" onTap={onTap} label="Start" />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(onTap).toHaveBeenCalledTimes(1);
    rerender(<ListenBubble state="listening" onTap={onTap} />);
    expect(screen.getByRole("button", { name: "Listening — speak now" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Listening — speak now");
  });

  it("uses default labels per state", () => {
    render(<ListenBubble state="speaking" />);
    expect(screen.getByRole("status")).toHaveTextContent("Bol Pao is talking");
  });
});

describe("StarBurst", () => {
  it("renders one star per point", () => {
    render(<StarBurst stars={3} />);
    expect(screen.getByLabelText("3 stars")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "star" })).toHaveLength(3);
  });
});

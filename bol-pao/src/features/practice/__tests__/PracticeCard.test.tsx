import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PracticeCard } from "@/features/practice/PracticeCard";

const item = { id: "w-cat", target: "cat", synonyms: [], sounds: ["k"], level: "word" as const, image: "1f408" };

describe("PracticeCard", () => {
  it("shows the picture, the word and the listening state", () => {
    render(<PracticeCard item={item} state="listening" showWord onSkip={vi.fn()} onRepeat={vi.fn()} />);
    expect(screen.getByRole("img", { name: "cat" })).toBeInTheDocument();
    expect(screen.getByText("cat")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/listening/i);
  });

  it("hides the word during screening", () => {
    render(<PracticeCard item={item} state="idle" showWord={false} onSkip={vi.fn()} onRepeat={vi.fn()} />);
    expect(screen.queryByText("cat")).not.toBeInTheDocument();
  });

  it("calls skip and repeat", () => {
    const onSkip = vi.fn();
    const onRepeat = vi.fn();
    render(<PracticeCard item={item} state="idle" showWord onSkip={onSkip} onRepeat={onRepeat} />);
    fireEvent.click(screen.getByRole("button", { name: /skip/i }));
    fireEvent.click(screen.getByRole("button", { name: /repeat/i }));
    expect(onSkip).toHaveBeenCalled();
    expect(onRepeat).toHaveBeenCalled();
  });
});

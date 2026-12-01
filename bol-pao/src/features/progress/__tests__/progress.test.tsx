import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccuracyBars } from "@/features/progress/AccuracyBars";
import { BeforeAfter } from "@/features/progress/BeforeAfter";

describe("AccuracyBars", () => {
  it("renders one row per sound with an accessible summary", () => {
    render(
      <AccuracyBars
        bySound={{
          k: [{ week: "2026-11-16", accuracy: 0.4 }, { week: "2026-11-23", accuracy: 0.7 }],
          s: [{ week: "2026-11-23", accuracy: 1 }],
        }}
      />,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByLabelText("k: week 1 40%, week 2 70%")).toBeInTheDocument();
    expect(screen.getByLabelText("s: week 1 100%")).toBeInTheDocument();
  });

  it("invites a game when there is no data", () => {
    render(<AccuracyBars bySound={{}} />);
    expect(screen.getByText("Play a game to see progress here.")).toBeInTheDocument();
  });

  it("orders sounds from weakest latest week", () => {
    render(<AccuracyBars bySound={{ s: [{ week: "w", accuracy: 0.9 }], k: [{ week: "w", accuracy: 0.2 }] }} />);
    const rows = screen.getAllByRole("listitem").map((li) => li.getAttribute("aria-label"));
    expect(rows[0]).toMatch(/^k:/);
  });
});

describe("BeforeAfter", () => {
  it("shows day 1 and today players per word", () => {
    render(<BeforeAfter items={[{ itemId: "w-cat", label: "cat", first: "https://x/1.webm", latest: "https://x/2.webm" }]} />);
    expect(screen.getByText("cat")).toBeInTheDocument();
    expect(screen.getByLabelText("cat, first try")).toHaveAttribute("src", "https://x/1.webm");
    expect(screen.getByLabelText("cat, latest try")).toHaveAttribute("src", "https://x/2.webm");
  });

  it("renders nothing without pairs", () => {
    const { container } = render(<BeforeAfter items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

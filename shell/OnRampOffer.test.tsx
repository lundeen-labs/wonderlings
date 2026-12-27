import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OnRampOffer } from "./OnRampOffer";

const offer = { place: { id: "number_meadow", name: "Banana Grove" }, speaker: "atlas" }; // Atlas offers Banana Grove

describe("OnRampOffer", () => {
  it("shows nothing when no place is offered", () => {
    render(<OnRampOffer offer={null} speak={false} onGo={vi.fn()} onStay={vi.fn()} />);
    expect(screen.queryByTestId("onramp-offer")).toBeNull();
  });

  it("asks a question, goes to the offered place or stays", async () => {
    const user = userEvent.setup();
    const onGo = vi.fn<(id: string) => void>();
    const onStay = vi.fn();
    render(<OnRampOffer offer={offer} speak={false} onGo={onGo} onStay={onStay} />);
    expect(screen.getByTestId("onramp-offer")).toHaveTextContent("Want to try Banana Grove for a bit?");
    await user.click(screen.getByTestId("onramp-go"));
    expect(onGo).toHaveBeenCalledWith("number_meadow");
    await user.click(screen.getByTestId("onramp-stay"));
    expect(onStay).toHaveBeenCalledTimes(1);
  });
});

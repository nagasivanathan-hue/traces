import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeeCalculator } from "../FeeCalculator";

describe("FeeCalculator", () => {
  it("steps through 1–6 events displaying ₹531 up to 4 events and +₹79 per extra event", () => {
    render(<FeeCalculator initialCount={1} maxEvents={10} />);

    const inc = screen.getByRole("button", { name: /increase number of events/i });
    expect(screen.getByTestId("fee-calc-count")).toHaveTextContent("1 event");
    expect(screen.getByTestId("fee-calc-total")).toHaveTextContent("₹531");

    // Step to 4 events -> still ₹531
    fireEvent.click(inc);
    fireEvent.click(inc);
    fireEvent.click(inc);
    expect(screen.getByTestId("fee-calc-count")).toHaveTextContent("4 events");
    expect(screen.getByTestId("fee-calc-total")).toHaveTextContent("₹531");

    // Step to 5 events -> ₹610
    fireEvent.click(inc);
    expect(screen.getByTestId("fee-calc-count")).toHaveTextContent("5 events");
    expect(screen.getByTestId("fee-calc-extra")).toHaveTextContent("₹79");
    expect(screen.getByTestId("fee-calc-total")).toHaveTextContent("₹610");

    // Step to 6 events -> ₹689
    fireEvent.click(inc);
    expect(screen.getByTestId("fee-calc-count")).toHaveTextContent("6 events");
    expect(screen.getByTestId("fee-calc-extra")).toHaveTextContent("₹158");
    expect(screen.getByTestId("fee-calc-total")).toHaveTextContent("₹689");
  });
});

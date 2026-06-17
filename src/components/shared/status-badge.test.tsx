import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it("renders label for a known order status", () => {
    render(<StatusBadge status="en_transito" />);
    expect(screen.getByText("En tránsito")).toBeInTheDocument();
  });
  it("falls back to the raw status when unknown", () => {
    render(<StatusBadge status="loquesea" />);
    expect(screen.getByText("loquesea")).toBeInTheDocument();
  });
});

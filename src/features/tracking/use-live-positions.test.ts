import { describe, it, expect } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { useLivePositions } from "./use-live-positions";

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return React.createElement(QueryClientProvider, { client: qc }, children);
}

describe("useLivePositions", () => {
  it("loads positions from the mock api with lat/lng coordinates", async () => {
    const { result } = renderHook(() => useLivePositions(), { wrapper });
    await waitFor(() => expect(result.current.length).toBeGreaterThan(0));
    expect(result.current[0]).toHaveProperty("lat");
    expect(result.current[0]).toHaveProperty("lng");
    expect(typeof result.current[0].vehicleId).toBe("string");
  });
});

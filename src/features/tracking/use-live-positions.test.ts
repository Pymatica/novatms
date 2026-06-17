import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { useLivePositions } from "./use-live-positions";

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return React.createElement(QueryClientProvider, { client: qc }, children);
}

describe("useLivePositions", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("loads initial positions then keeps the same set on each tick", async () => {
    const { result } = renderHook(() => useLivePositions(), { wrapper });
    await act(async () => { await vi.runOnlyPendingTimersAsync(); });
    await waitFor(() => expect(result.current.length).toBeGreaterThan(0));
    const count = result.current.length;
    const firstId = result.current[0].vehicleId;
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current.length).toBe(count);
    expect(result.current[0].vehicleId).toBe(firstId);
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const navigate = vi.fn();
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig<typeof import("react-router-dom")>()),
  useNavigate: () => navigate,
}));

const markRead = { mutate: vi.fn() };
vi.mock("@/lib/api/hooks", () => ({
  useNotifications: () => ({ data: [
    { id: "n1", type: "retraso", title: "Viaje con retraso", body: "Retraso detectado", linkTo: "/trips/t7", read: false, createdAt: new Date().toISOString() },
  ] }),
  useMarkNotificationRead: () => markRead,
  useMarkAllNotificationsRead: () => ({ mutate: vi.fn() }),
}));

import { NotificationBell } from "./notification-bell";

describe("NotificationBell", () => {
  beforeEach(() => { navigate.mockClear(); markRead.mutate.mockClear(); });

  // Regression: clicking a notification must close the Radix dropdown, otherwise
  // body keeps `pointer-events: none` and the whole page freezes after navigation.
  it("navigates, marks read, and closes the menu on click", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><NotificationBell /></MemoryRouter>);

    await user.click(screen.getAllByRole("button")[0]); // the bell trigger
    const item = await screen.findByText("Viaje con retraso");
    await user.click(item);

    expect(markRead.mutate).toHaveBeenCalledWith("n1");
    expect(navigate).toHaveBeenCalledWith("/trips/t7");
    // menu closed → notification no longer in the DOM
    await waitFor(() => expect(screen.queryByText("Viaje con retraso")).not.toBeInTheDocument());
  });
});

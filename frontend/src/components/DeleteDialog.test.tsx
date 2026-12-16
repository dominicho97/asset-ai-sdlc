import { it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { DeleteDialog } from "./DeleteDialog";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("cancel sends no DELETE", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const close = vi.fn();
  render(
    <MemoryRouter>
      <DeleteDialog
        resource="organizations"
        id="1"
        name="Acme"
        onClose={close}
        onDeleted={() => {}}
      />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByText("Cancel"));
  expect(fetch).not.toHaveBeenCalled();
  expect(close).toHaveBeenCalledOnce();
});

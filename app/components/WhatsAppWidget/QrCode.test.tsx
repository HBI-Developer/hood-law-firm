import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import QrCode from "./QrCode";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@iconify/react", () => ({ Icon: () => null }));

describe("WhatsApp QrCode", () => {
  it("shows the loading state with the image hidden until it loads", () => {
    render(<QrCode />);

    const image = screen.getByTestId("whatsapp-qr-image");

    expect(screen.getByTestId("whatsapp-qr-loading")).toBeVisible();
    expect(screen.getByText("whatsapp.qr_loading")).toBeVisible();
    expect(image.className).toContain("opacity-0");

    fireEvent.load(image);

    expect(screen.queryByTestId("whatsapp-qr-loading")).not.toBeInTheDocument();
    expect(image.className).toContain("opacity-100");
    expect(image).toHaveAttribute("alt", "WhatsApp QR Code");
  });

  it("shows an error with retry when the image fails, and retry reloads", () => {
    render(<QrCode />);

    const image = screen.getByTestId("whatsapp-qr-image");
    fireEvent.error(image);

    expect(screen.getByTestId("whatsapp-qr-error")).toBeVisible();
    expect(screen.getByText("whatsapp.qr_error")).toBeVisible();
    expect(screen.queryByTestId("whatsapp-qr-loading")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "whatsapp.qr_retry" }));

    expect(screen.getByTestId("whatsapp-qr-loading")).toBeVisible();
    expect(screen.queryByTestId("whatsapp-qr-error")).not.toBeInTheDocument();
    // A fresh <img> element is mounted for the new attempt.
    expect(screen.getByTestId("whatsapp-qr-image")).not.toBe(image);
  });
});

import { renderHook } from "@testing-library/react";
import type { TFunction } from "i18next";
import type { UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import { describe, expect, it, vi } from "vitest";
import type { FormResponse } from "~/types";
import { useFormSubmitFeedback } from "./useFormSubmitFeedback";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const mockedToastError = vi.mocked(toast.error);

function setup() {
  const setError = vi.fn();
  const onSuccess = vi.fn();
  const t = vi.fn((key: string) => key);
  const props = (data: FormResponse | undefined, state: string) => ({
    fetcher: { data, state },
    setError: setError as unknown as UseFormSetError<Record<string, unknown>>,
    t: t as unknown as TFunction,
    onSuccess,
  });

  return { setError, onSuccess, t, props };
}

describe("useFormSubmitFeedback", () => {
  it("calls onSuccess once and ignores repeated responses", () => {
    const { onSuccess, props } = setup();
    const response: FormResponse = { status: "success" };
    const { rerender } = renderHook(useFormSubmitFeedback, {
      initialProps: props(undefined, "idle"),
    });

    rerender(props(response, "idle"));
    expect(onSuccess).toHaveBeenCalledOnce();

    rerender(props(response, "idle"));
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it("ignores responses while the fetcher is busy", () => {
    const { onSuccess, props } = setup();
    const response: FormResponse = { status: "success" };
    const { rerender } = renderHook(useFormSubmitFeedback, {
      initialProps: props(response, "submitting"),
    });

    expect(onSuccess).not.toHaveBeenCalled();

    rerender(props(response, "idle"));
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it("maps server field errors to react-hook-form", () => {
    const { setError, onSuccess, props } = setup();
    const response: FormResponse = {
      status: "validation_failed",
      errors: { firstName: ["too_short_name"], email: [] },
    };
    const { rerender } = renderHook(useFormSubmitFeedback, {
      initialProps: props(undefined, "idle"),
    });

    rerender(props(response, "idle"));

    expect(setError).toHaveBeenCalledOnce();
    expect(setError).toHaveBeenCalledWith("firstName", {
      type: "server",
      message: "too_short_name",
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows a translated toast for other failures", () => {
    const { t, props } = setup();
    const response: FormResponse = { status: "server_error" };
    const { rerender } = renderHook(useFormSubmitFeedback, {
      initialProps: props(undefined, "idle"),
    });

    rerender(props(response, "idle"));

    expect(t).toHaveBeenCalledWith("toast.error_title");
    expect(t).toHaveBeenCalledWith("toast.error_retry");
    expect(mockedToastError).toHaveBeenCalledWith("toast.error_title", {
      description: "toast.error_retry",
      icon: expect.anything(),
    });
  });
});

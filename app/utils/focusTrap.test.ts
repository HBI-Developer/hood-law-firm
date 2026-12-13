import { beforeEach, describe, expect, it } from "vitest";
import { focusableElements, trapTabKeyDown } from "./focusTrap";

function panel(html: string) {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

function tabEvent(shiftKey = false) {
  return new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true });
}

describe("focusableElements", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("returns focusable descendants in document order", () => {
    const container = panel(
      `<button>one</button><a href="/x">two</a><input /><span tabindex="0">three</span>`,
    );

    expect(focusableElements(container).map((element) => element.tagName)).toEqual([
      "BUTTON",
      "A",
      "INPUT",
      "SPAN",
    ]);
  });

  it("skips disabled controls and tabindex=-1", () => {
    const container = panel(
      `<button disabled>off</button><input disabled /><span tabindex="-1">off</span><button>on</button>`,
    );

    expect(focusableElements(container)).toHaveLength(1);
    expect(focusableElements(container)[0]?.textContent).toBe("on");
  });

  it("returns an empty list for a missing panel", () => {
    expect(focusableElements(null)).toEqual([]);
    expect(focusableElements(panel("<p>no controls</p>"))).toEqual([]);
  });
});

describe("trapTabKeyDown", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("wraps Tab from the last item to the first", () => {
    const items = focusableElements(panel(`<button>a</button><button>b</button>`));
    items[1]?.focus();

    const event = tabEvent();
    trapTabKeyDown(event, items);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(items[0]);
  });

  it("wraps Shift+Tab from the first item to the last", () => {
    const items = focusableElements(panel(`<button>a</button><button>b</button>`));
    items[0]?.focus();

    const event = tabEvent(true);
    trapTabKeyDown(event, items);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(items[1]);
  });

  it("leaves Tab untouched in the middle of the panel", () => {
    const items = focusableElements(
      panel(`<button>a</button><button>b</button><button>c</button>`),
    );
    items[1]?.focus();

    const event = tabEvent();
    trapTabKeyDown(event, items);

    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(items[1]);
  });

  it("ignores non-Tab keys and empty item lists", () => {
    const items = focusableElements(panel(`<button>a</button>`));
    items[0]?.focus();

    const enter = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    trapTabKeyDown(enter, items);
    expect(enter.defaultPrevented).toBe(false);

    const tab = tabEvent();
    trapTabKeyDown(tab, []);
    expect(tab.defaultPrevented).toBe(false);
  });
});

import * as NodeFS from "node:fs";

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { WorkspacePageHeader } from "./WorkspacePageHeader";

interface TransitionEndEvent {
  readonly type: "transitionend";
  readonly target: TestNode;
  readonly propertyName: string;
}

type Listener = (event: TransitionEndEvent) => void;

class TestNode {
  parentNode: TestNode | null = null;
  childNodes: TestNode[] = [];
  readonly nodeName: string;
  readonly tagName: string;
  readonly namespaceURI = "http://www.w3.org/1999/xhtml";
  readonly style = {};
  readonly attributes = new Set<string>();
  readonly listeners = new Map<string, Listener>();
  constructor(
    name: string,
    readonly ownerDocument: TestNode | null = null,
    readonly nodeType = 1,
  ) {
    this.nodeName = name.toUpperCase();
    this.tagName = this.nodeName;
  }
  set textContent(_value: string) {
    this.childNodes = [];
  }
  appendChild(child: TestNode) {
    child.parentNode = this;
    this.childNodes.push(child);

    return child;
  }
  removeChild(child: TestNode) {
    this.childNodes.splice(this.childNodes.indexOf(child), 1);
    child.parentNode = null;

    return child;
  }
  createElement(name: string) {
    return new TestNode(name, this);
  }
  addEventListener(name: string, listener: Listener, capture: boolean) {
    if (!capture) this.listeners.set(name, listener);
  }
  removeEventListener() {}
  setAttribute(name: string) {
    this.attributes.add(name);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
}

// The attributes a header needs before motion.css eases its right padding. While
// they all match, any padding change animates, including one caused by a resize.
const easedBy = (() => {
  const css = NodeFS.readFileSync(new URL("../styles/motion.css", import.meta.url), "utf8");

  const selector = css.match(
    /\n\s*(\[data-workspace-header\]\S*)\s*\{\s*transition:[^;]*padding-right/,
  )?.[1];

  return [...(selector ?? "").matchAll(/\[([\w-]+)\]/g)].map((match) => match[1]!);
})();

let root: Root;

let container: TestNode;

let reducedMotion: boolean;

beforeEach(() => {
  vi.useFakeTimers();
  reducedMotion = false;
  const document = new TestNode("#document", null, 9);
  vi.stubGlobal("document", document);
  vi.stubGlobal("window", {
    document,
    HTMLIFrameElement: TestNode,
    addEventListener() {},
    removeEventListener() {},
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    matchMedia: () => ({ matches: reducedMotion }),
  });
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  root = createRoot(container as never);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const render = (open: boolean) =>
  act(async () => root.render(<WorkspacePageHeader detailsPanelOpen={open} />));

const wait = (ms: number) => act(async () => vi.advanceTimersByTime(ms));

const finishTransition = (propertyName: string) =>
  act(async () =>
    container.listeners.get("transitionend")!({
      type: "transitionend",
      target: container.childNodes[0]!,
      propertyName,
    }),
  );

const eases = () => easedBy.every((name) => container.childNodes[0]!.attributes.has(name));

describe("workspace header right padding", () => {
  it("finds the eased header rule", () => {
    expect(easedBy).toContain("data-workspace-header");
    expect(easedBy.length).toBeGreaterThan(1);
  });

  it("does not ease when the page loads with details open", async () => {
    await render(true);
    expect(eases()).toBe(false);
  });

  it("eases while details open and stops once the padding settles", async () => {
    await render(false);
    expect(eases()).toBe(false);

    await render(true);
    expect(eases()).toBe(true);

    await finishTransition("padding-left");
    expect(eases()).toBe(true);

    await finishTransition("padding-right");
    expect(eases()).toBe(false);
  });

  it("stops easing when no padding transition ran", async () => {
    await render(false);
    await render(true);
    await wait(600);
    expect(eases()).toBe(false);
  });

  it("eases a reopen that reverses a close for its full length", async () => {
    await render(false);
    await render(true);
    await wait(350);
    await render(false);
    expect(eases()).toBe(false);

    await wait(17);
    await render(true);
    await wait(400);
    expect(eases()).toBe(true);

    await finishTransition("padding-right");
    expect(eases()).toBe(false);
  });

  it("does not ease with reduced motion", async () => {
    reducedMotion = true;
    await render(false);
    await render(true);
    expect(eases()).toBe(false);
  });
});

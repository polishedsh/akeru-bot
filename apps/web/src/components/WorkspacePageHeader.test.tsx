import * as NodeFS from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { WorkspacePageHeader, detailsToggleInsetClass } from "./WorkspacePageHeader";

const TOGGLE_INSET =
  "pr-[calc(var(--workspace-controls-right)+var(--workspace-titlebar-control-size)+var(--workspace-titlebar-control-gap))]!";

describe("detailsToggleInsetClass", () => {
  it("reserves the floating toggle at every width while the desktop panel is closed", () => {
    expect(detailsToggleInsetClass(false)).toBe(TOGGLE_INSET);
  });

  it("reserves it only below the inline breakpoint while the desktop panel is open", () => {
    expect(detailsToggleInsetClass(true)).toBe(`max-[980px]:${TOGGLE_INSET}`);
  });

  it("adds nothing on pages without a details panel", () => {
    expect(detailsToggleInsetClass(undefined)).toBeNull();
  });
});

describe("WorkspacePageHeader", () => {
  const css = NodeFS.readFileSync(new URL("../styles/sidebar-layout.css", import.meta.url), "utf8");

  it("keeps chat actions and the sidebar toggle clear of native window controls", () => {
    const inset = css.match(
      /\[data-sidebar-experiment\]\s*\{[^}]*--workspace-controls-right:\s*([^;]+);/,
    )?.[1];

    expect(inset).toMatch(/^max\(/);
    expect(inset).toContain("var(--workspace-native-controls-inset)");
    expect(inset).toContain("env(safe-area-inset-right)");
  });

  it("reserves a row above panel titles for the fixed toggle under a window overlay", () => {
    expect(css).toContain(".wco [data-sidebar-experiment] [data-details-column]:has(> header)");
    expect(css).toContain("padding-top: var(--workspace-topbar-height)");
  });

  it("applies the toggle inset after the default right padding", () => {
    const markup = renderToStaticMarkup(<WorkspacePageHeader detailsPanelOpen={false} />);
    expect(markup).toContain(TOGGLE_INSET);
    expect(renderToStaticMarkup(<WorkspacePageHeader />)).not.toContain(
      "--workspace-controls-right",
    );
  });
});

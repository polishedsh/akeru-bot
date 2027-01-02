import type { ComponentPropsWithoutRef } from "react";

import { cn } from "../lib/utils";
import { COLLAPSED_SIDEBAR_TITLEBAR_INSET_CLASS } from "../workspaceTitlebar";
import { useDetailsPanelState } from "./roster/useDetailsPanelState";

/**
 * Right inset for a header that a details panel toggle floats over. The toggle
 * is always fixed at the top-right below the inline breakpoint, and on wider
 * screens only while the desktop panel is closed.
 */
export function detailsToggleInsetClass(detailsPanelOpen: boolean | undefined): string | null {
  if (detailsPanelOpen === undefined) return null;

  return detailsPanelOpen
    ? "max-[981px]:pr-[calc(var(--workspace-controls-right)+var(--workspace-titlebar-control-size)+var(--workspace-titlebar-control-gap))]!"
    : "pr-[calc(var(--workspace-controls-right)+var(--workspace-titlebar-control-size)+var(--workspace-titlebar-control-gap))]!";
}

/** Shared workspace top-bar geometry. */
export function WorkspacePageHeader({
  electron = false,
  reserveNativeControls = electron,
  detailsPanelOpen,
  className,
  ...props
}: ComponentPropsWithoutRef<"header"> & {
  readonly electron?: boolean;
  readonly reserveNativeControls?: boolean;
  /** Set on pages with a bot or group details panel so its toggle never covers header actions. */
  readonly detailsPanelOpen?: boolean;
}) {
  // Tracks the header's own padding, so a resize or a panel that settles first
  // never starts or cuts short the release.
  const details = useDetailsPanelState(detailsPanelOpen ?? false, "padding-right");

  return (
    <header
      data-workspace-header=""
      data-details-opening={details.state === "opening" ? "" : undefined}
      onTransitionEnd={details.onTransitionEnd}
      className={cn(
        "flex h-(--workspace-topbar-height) min-h-(--workspace-topbar-height) shrink-0 items-center gap-3 pl-safe-left-0.75rem pr-safe-right-0.75rem transition-padding-left duration-200 ease-linear motion-reduce:transition-none sm:pl-safe-left-1.25rem sm:pr-safe-right-1.25rem",
        electron && "drag-region",
        reserveNativeControls && "wco:pr-(--workspace-native-controls-inset)",
        COLLAPSED_SIDEBAR_TITLEBAR_INSET_CLASS,
        // Below md the main sidebar hides and a fixed toggle sits at the left
        // edge of the top bar, so the title starts after it.
        "max-md:pl-titlebar-controls-end!",
        detailsToggleInsetClass(detailsPanelOpen),
        className,
      )}
      {...props}
    />
  );
}

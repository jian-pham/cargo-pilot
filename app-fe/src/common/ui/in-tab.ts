"use client"

import type { Dialog } from "@base-ui/react/dialog"

import { useTab } from "@/common/navigation/tab-context"

/** For the Portal of every popup: the tab it was opened in, or the page. Our only change to the files of shadcn/ui. */
export const usePopups = () => useTab()?.popups ?? undefined

/**
 * For the Root of a dialog or a sheet. Outside a tab it covers the page. Inside a tab it covers that tab only: the user can go to another one and come
 * back, and neither the click on the way nor an Escape over there closes it.
 */
export function useInTab(onOpenChange: Dialog.Root.Props["onOpenChange"]): Dialog.Root.Props {
  const tab = useTab()
  if (!tab?.popups) return { onOpenChange }
  return {
    modal: "trap-focus",
    disablePointerDismissal: true,
    onOpenChange: (open, details) => {
      if (!open && !tab.active && details.reason === "escape-key") return details.cancel()
      onOpenChange?.(open, details)
    },
  }
}

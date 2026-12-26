"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

export { toast } from "sonner"

// Without next-themes: our colours already follow the theme by themselves.
const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    position="top-right"
    // Below the header, so that the menu of the account stays in reach.
    offset={{ top: 56, right: 16 }}
    mobileOffset={{ top: 56 }}
    icons={{
      success: <CircleCheckIcon className="size-4 text-success" />,
      info: <InfoIcon className="size-4 text-info" />,
      warning: <TriangleAlertIcon className="size-4 text-warning" />,
      error: <OctagonXIcon className="size-4 text-destructive" />,
      loading: <Loader2Icon className="size-4 animate-spin" />,
    }}
    style={
      {
        "--normal-bg": "var(--color-popover)",
        "--normal-text": "var(--color-popover-foreground)",
        "--normal-border": "var(--color-border)",
        "--border-radius": "var(--radius-lg)",
      } as React.CSSProperties
    }
    {...props}
  />
)

export { Toaster }

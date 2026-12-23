"use client"

import { useTranslations } from "next-intl"

/** The name of the cross in a dialog or a sheet, for a screen reader. */
export const CloseLabel = () => <span className="sr-only">{useTranslations("common")("close")}</span>

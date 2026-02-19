"use client"

import { useEffect } from "react"
import { applyThemeOnLoad } from "@/lib/theme"

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applyThemeOnLoad()
  }, [])

  return <>{children}</>
}

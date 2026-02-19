export type Theme = "dark" | "light"

const THEME_STORAGE_KEY = "schedor.theme"

export function getTheme(): Theme {
  if (typeof window === "undefined") return "dark"
  
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return (stored === "light" || stored === "dark") ? stored : "dark"
  } catch {
    return "dark"
  }
}

export function setTheme(theme: Theme): void {
  if (typeof window === "undefined") return
  
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
    document.documentElement.setAttribute("data-theme", theme)
    document.documentElement.classList.toggle("dark", theme === "dark")
  } catch (error) {
    console.error("[Theme] Failed to save theme:", error)
  }
}

export function applyThemeOnLoad(): void {
  if (typeof window === "undefined") return
  const theme = getTheme()
  document.documentElement.setAttribute("data-theme", theme)
  document.documentElement.classList.toggle("dark", theme === "dark")
}


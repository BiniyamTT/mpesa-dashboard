"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"
// Removed: import { type ThemeProviderProps } from "next-themes/dist/types"

// The ThemeProviderProps can be passed directly to the function signature from next-themes if needed, 
// but for simplicity and stability, we use the standard NextThemesProvider type.
export function ThemeProvider({ children, ...props }: any) { 
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}
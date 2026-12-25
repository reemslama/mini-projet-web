import { createContext, useContext } from "react";
import type { ThemeMode } from "./theme-mode";

export type ThemeModeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
};

export const ThemeModeContext = createContext<ThemeModeContextValue>({
  mode: "system",
  setMode: () => {},
});

export function useThemeMode() {
  return useContext(ThemeModeContext);
}

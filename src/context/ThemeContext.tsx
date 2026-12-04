import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  Dispatch,
  SetStateAction,
} from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  setTheme: Dispatch<SetStateAction<Theme>>;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "dms-qa-theme";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved =
    localStorage.getItem(THEME_STORAGE_KEY) ||
    localStorage.getItem("theme") ||
    localStorage.getItem("vite-ui-theme");
  if (saved === "dark" || saved === "light") {
    return saved;
  }
  return "light";
}

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);

    localStorage.setItem(THEME_STORAGE_KEY, theme);
    localStorage.setItem("theme", theme);
    localStorage.setItem("vite-ui-theme", theme);

    window.dispatchEvent(new Event("theme-change"));
  }, [theme]);

  useEffect(() => {
    const syncTheme = () => {
      const current = getInitialTheme();
      setTheme((prev) => (prev !== current ? current : prev));
    };

    window.addEventListener("storage", syncTheme);
    window.addEventListener("theme-change", syncTheme);
    return () => {
      window.removeEventListener("storage", syncTheme);
      window.removeEventListener("theme-change", syncTheme);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme harus digunakan di dalam ThemeProvider");
  }
  return context;
}
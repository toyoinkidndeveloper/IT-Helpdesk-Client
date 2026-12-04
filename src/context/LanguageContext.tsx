import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { getTranslation, type Language } from "@/translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

const STORAGE_KEY = "dms-qa-language";

function isValidLanguage(val: unknown): val is Language {
  return val === "en" || val === "id" || val === "ja";
}

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isValidLanguage(saved)) {
      return saved;
    }
  } catch (e) {
    console.error("Failed to read language from localStorage", e);
  }
  return "id";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() =>
    getInitialLanguage()
  );

  const setLanguage = useCallback((lang: Language) => {
    if (!isValidLanguage(lang)) return;
    try {
      setLanguageState(lang);
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
      window.dispatchEvent(new CustomEvent("language-change", { detail: lang }));
    } catch (e) {
      console.error("Failed to save language to localStorage", e);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;

    const syncFromStorage = (e?: Event) => {
      const storageEvent = e as StorageEvent | undefined;
      if (
        storageEvent &&
        storageEvent.key &&
        storageEvent.key !== STORAGE_KEY
      ) {
        return;
      }
      try {
        const currentStored = localStorage.getItem(STORAGE_KEY);
        if (isValidLanguage(currentStored) && currentStored !== language) {
          setLanguageState(currentStored);
        }
      } catch {
        // Abaikan jika storage diblokir
      }
    };

    window.addEventListener("storage", syncFromStorage);
    window.addEventListener("language-change", syncFromStorage);
    return () => {
      window.removeEventListener("storage", syncFromStorage);
      window.removeEventListener("language-change", syncFromStorage);
    };
  }, [language]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      return getTranslation(language, key, params);
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside a LanguageProvider");
  }
  return {
    language: isValidLanguage(context.language)
      ? context.language
      : ("id" as Language),
    setLanguage: context.setLanguage,
    t: context.t,
  };
}
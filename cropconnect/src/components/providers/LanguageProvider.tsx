"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Language = "en" | "kn" | "hi";

type Dictionary = {
  home: string;
  marketplace: string;
  prices: string;
  transport: string;
  storage: string;
  about: string;
  signIn: string;
  register: string;
  dashboard: string;
  signOut: string;
  search: string;
  languageNote: string;
};

const DICTIONARIES: Record<Language, Dictionary> = {
  en: {
    home: "Home",
    marketplace: "Marketplace",
    prices: "Market Prices",
    transport: "Transport",
    storage: "Storage",
    about: "About",
    signIn: "Sign in",
    register: "Create account",
    dashboard: "Dashboard",
    signOut: "Sign out",
    search: "Search crops",
    languageNote: "Navigation is translated. Listing content stays in English."
  },
  kn: {
    home: "ಮುಖಪುಟ",
    marketplace: "ಮಾರುಕಟ್ಟೆ",
    prices: "ಮಾರುಕಟ್ಟೆ ದರಗಳು",
    transport: "ಸಾರಿಗೆ",
    storage: "ಶೇಖರಣೆ",
    about: "ನಮ್ಮ ಬಗ್ಗೆ",
    signIn: "ಸೈನ್ ಇನ್",
    register: "ಖಾತೆ ತೆರೆಯಿರಿ",
    dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    signOut: "ಸೈನ್ ಔಟ್",
    search: "ಬೆಳೆ ಹುಡುಕಿ",
    languageNote: "ನ್ಯಾವಿಗೇಷನ್ ಭಾಷಾಂತರಿಸಲಾಗಿದೆ. ಹರಿವಿನ ವಿವರಗಳು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿವೆ."
  },
  hi: {
    home: "होम",
    marketplace: "बाज़ार",
    prices: "मंडी भाव",
    transport: "परिवहन",
    storage: "भंडारण",
    about: "हमारे बारे में",
    signIn: "साइन इन",
    register: "खाता बनाएँ",
    dashboard: "डैशबोर्ड",
    signOut: "साइन आउट",
    search: "फसल खोजें",
    languageNote: "नेविगेशन का अनुवाद किया गया है। सूची की जानकारी अंग्रेज़ी में है।"
  }
};

type LanguageValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: keyof Dictionary) => string;
  note: string;
};

const LanguageContext = createContext<LanguageValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const stored = window.localStorage.getItem("cc_language") as Language | null;
    if (stored && stored in DICTIONARIES) setLanguageState(stored);
  }, []);

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    window.localStorage.setItem("cc_language", next);
    document.documentElement.lang = next;
  };

  const value = useMemo<LanguageValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => DICTIONARIES[language][key],
      note: DICTIONARIES[language].languageNote
    }),
    [language]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}

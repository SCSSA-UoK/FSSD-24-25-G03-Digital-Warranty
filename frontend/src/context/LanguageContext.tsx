import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  CustomerLang,
  getStoredCustomerLang,
  setStoredCustomerLang,
} from '../utils/customerI18n';

interface LanguageContextValue {
  lang: CustomerLang;
  setLang: (lang: CustomerLang) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<CustomerLang>(() => getStoredCustomerLang());

  const setLang = (nextLang: CustomerLang) => {
    setLangState(nextLang);
    setStoredCustomerLang(nextLang);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

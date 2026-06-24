'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import en from './locales/en.json';
import th from './locales/th.json';

type Language = 'en' | 'th';

type Dictionary = typeof en;

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const dictionaries: Record<Language, Dictionary> = { en, th };

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const [language, setLanguageState] = useState<Language>('th');

    // Load saved language on mount
    useEffect(() => {
        const saved = localStorage.getItem('app_lang') as Language;
        if (saved && (saved === 'en' || saved === 'th')) {
            setLanguageState(saved);
        }
    }, []);

    const setLanguage = (lang: Language) => {
        setLanguageState(lang);
        localStorage.setItem('app_lang', lang);
    };

    const t = (key: string): string => {
        const keys = key.split('.');
        let value: any = dictionaries[language];
        for (const k of keys) {
            if (value && typeof value === 'object' && k in value) {
                value = value[k];
            } else {
                // Fallback to English if translation is missing
                let fallback: any = dictionaries['en'];
                for (const fbK of keys) {
                    if (fallback && typeof fallback === 'object' && fbK in fallback) {
                        fallback = fallback[fbK];
                    } else {
                        return key;
                    }
                }
                return typeof fallback === 'string' ? fallback : key;
            }
        }
        return typeof value === 'string' ? value : key;
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}

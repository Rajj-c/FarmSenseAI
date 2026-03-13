import React, { createContext, useContext, useState, useEffect } from 'react';
import en from '../i18n/en.json';
import ta from '../i18n/ta.json';
import hi from '../i18n/hi.json';
import { useAuth } from './AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const LangContext = createContext();

const translations = { en, ta, hi };

export function useTranslation() {
  return useContext(LangContext);
}

export function LangProvider({ children }) {
  const { currentUser, userProfile } = useAuth();
  const [lang, setLang] = useState('en');

  useEffect(() => {
    if (userProfile?.language) {
      setLang(userProfile.language);
    } else {
      const savedLang = localStorage.getItem('farmsense_lang');
      if (savedLang && ['en', 'ta', 'hi'].includes(savedLang)) {
        setLang(savedLang);
      }
    }
  }, [userProfile]);

  const changeLanguage = async (newLang) => {
    setLang(newLang);
    localStorage.setItem('farmsense_lang', newLang);
    if (currentUser && userProfile) {
      try {
        const docRef = doc(db, 'farmers', currentUser.uid);
        await updateDoc(docRef, { language: newLang });
      } catch (err) {
        console.error('Failed to save language preference', err);
      }
    }
  };

  const t = (key, params = {}) => {
    const keys = key.split('.');
    let value = translations[lang];
    for (const k of keys) {
      if (value === undefined) break;
      value = value[k];
    }
    
    let result = value || key;
    
    // Simple parameter replacement like {name}
    if (typeof result === 'string') {
      Object.keys(params).forEach(p => {
        result = result.replace(`{${p}}`, params[p]);
      });
    }
    
    return result;
  };

  return (
    <LangContext.Provider value={{ lang, changeLanguage, t }}>
      {children}
    </LangContext.Provider>
  );
}

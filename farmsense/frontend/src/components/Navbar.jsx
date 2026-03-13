import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useTranslation } from '../context/LangContext';
import { auth } from '../firebase/config';
import { signOut } from 'firebase/auth';

export default function Navbar() {
  const { lang, changeLanguage, t } = useTranslation();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error(err);
    }
  };

  const navClass = ({ isActive }) =>
    `flex flex-shrink-0 items-center gap-1.5 px-3 md:px-4 py-2 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? 'bg-leaf text-white'
        : 'text-white/60 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <nav className="bg-soil px-4 md:px-8 h-16 sticky top-0 z-50 flex items-center justify-between shadow-soft overflow-x-hidden">
      <div className="font-display text-xl font-black text-wheat tracking-tight mr-4 flex-shrink-0">
        Farm<span className="text-sprout">Sense</span> AI
      </div>

      <div className="flex-1 overflow-x-auto no-scrollbar py-2">
        <div className="flex items-center gap-2 w-max">
          <NavLink to="/" className={navClass} end>🏠 {t('nav.home')}</NavLink>
          <NavLink to="/crop" className={navClass}>🌾 {t('nav.crop')}</NavLink>
          <NavLink to="/pest" className={navClass}>🐛 {t('nav.pest')}</NavLink>
          <NavLink to="/market" className={navClass}>📈 {t('nav.market')}</NavLink>
          <NavLink to="/irrigation" className={navClass}>💧 {t('nav.water')}</NavLink>
        </div>
      </div>

      <div className="flex items-center gap-3 ml-4 flex-shrink-0">
        <div id="google_translate_element" className="hidden md:block !mt-1"></div>
        <Link to="/profile-setup" className="text-white/60 hover:text-white text-sm font-medium mx-2 flex items-center gap-1">
          👤 Profile
        </Link>
        <button onClick={handleLogout} className="text-white/60 hover:text-white text-sm font-medium">
          {t('nav.logout')}
        </button>
      </div>
    </nav>
  );
}

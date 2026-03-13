import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { getWeather } from '../services/apiService';

const TIPS = [
  "Apply neem oil spray early morning to prevent aphid infestation during humid season.",
  "Check soil moisture by digging 2 inches deep before watering to save water.",
  "Rotate your crops every season to maintain soil fertility and break pest cycles.",
  "Use yellow sticky traps to organically control flying insects in your vegetable patches.",
  "Mulching with dry leaves helps retain soil moisture during peak summer."
];

export default function Home() {
  const { t } = useTranslation();
  const { userProfile, currentUser } = useAuth();
  const navigate = useNavigate();
  const [weatherData, setWeatherData] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [weatherError, setWeatherError] = useState('');

  const getGreetingTime = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('home.morning');
    if (hour < 17) return t('home.afternoon');
    return t('home.evening');
  };

  const currentTip = TIPS[new Date().getDay() % TIPS.length];
  const currentMonth = new Date().toLocaleString('default', { month: 'long' });

  useEffect(() => {
    async function fetchDashboardData() {
      if (!userProfile?.district) {
        setLoadingWeather(false);
        return;
      }
      try {
        const res = await getWeather({ district: userProfile.district });
        if (res.data?.success && res.data.data.length > 0) {
          setWeatherData(res.data.data);
        } else {
          setWeatherError(JSON.stringify(res.data) || "No data returned");
        }
      } catch (err) {
        console.error("Weather fetch failed", err);
        setWeatherError(err.message || String(err));
      } finally {
        setLoadingWeather(false);
      }
    }
    fetchDashboardData();
  }, [userProfile]);

  const FeatureCard = ({ icon, title, desc, path }) => (
    <div 
      onClick={() => navigate(path)}
      className="bg-white rounded-[18px] p-6 cursor-pointer border-[1.5px] border-transparent shadow-[0_3px_16px_rgba(44,26,14,0.08)] hover:border-sprout hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(44,26,14,0.12)] transition-all text-center flex flex-col h-full"
    >
      <div className="text-[2.2rem] mb-3 leading-none">{icon}</div>
      <h3 className="font-bold text-[0.95rem] text-soil mb-1.5 leading-tight">{title}</h3>
      <p className="text-[0.78rem] text-bark leading-[1.4] mt-auto">{desc}</p>
    </div>
  );

  return (
    <div className="animate-fade-in max-w-[960px] mx-auto pb-10">
      
      {/* SECTION HEADER */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 bg-gradient-to-br from-leaf to-sprout rounded-xl flex items-center justify-center text-xl shrink-0 text-white shadow-sm">
          🌱
        </div>
        <div>
          <h1 className="font-display text-[1.6rem] font-extrabold text-soil leading-tight">
            {t('home.greeting', { timeOfDay: getGreetingTime(), name: userProfile?.name?.split(' ')[0] || 'Farmer' })}
          </h1>
          <p className="text-[0.85rem] text-bark font-medium">What would you like to do today?</p>
        </div>
      </div>

      {/* FEATURE CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <FeatureCard icon="🌾" title={t('home.cropRec')} desc={t('home.cropRecDesc')} path="/crop" />
        <FeatureCard icon="🔬" title={t('home.pestCheck')} desc={t('home.pestCheckDesc')} path="/pest" />
        <FeatureCard icon="📊" title={t('home.marketPrices')} desc={t('home.marketPricesDesc')} path="/market" />
        <FeatureCard icon="💧" title={t('home.waterPlanner')} desc={t('home.waterPlannerDesc')} path="/irrigation" />
      </div>

      {/* WEATHER CARD */}
      <div className="bg-gradient-to-br from-[#2C1A0E] to-[#4A2C17] rounded-[20px] p-6 text-white mt-6 shadow-[0_4px_24px_rgba(44,26,14,0.12)] border border-white/5 relative overflow-hidden">
        <div className="flex items-center gap-4 flex-wrap relative z-10">
          <div className="flex-1 min-w-[200px]">
            <h3 className="font-display text-[1.2rem] font-bold text-wheat mb-2 flex items-center gap-2">
              🌤 Today's Weather Advisory
            </h3>
            {loadingWeather ? (
              <div className="h-4 w-3/4 bg-white/10 rounded animate-pulse mb-1"></div>
            ) : (
              <p className="text-[0.85rem] text-[#F5EDD8]/70 leading-[1.5]">
                {weatherData && weatherData.length > 0 ? `Expect ${weatherData[0].desc?.toLowerCase() || weatherData[0].condition?.toLowerCase()} today. Make sure to schedule your farm activities like spraying or sowing according to the current conditions.` : weatherError ? `Debug: ${weatherError}` : 'Weather data currently unavailable. Please check your internet connection or update your location.'}
              </p>
            )}
          </div>
          <div className="text-center bg-white/5 rounded-2xl px-6 py-4 border border-white/10 shrink-0">
            {loadingWeather ? (
               <div className="w-16 h-16 bg-white/10 rounded-full animate-pulse mx-auto"></div>
            ) : (
               <>
                 <div className="text-[2.5rem] leading-none mb-1">{weatherData && weatherData.length > 0 ? weatherData[0].icon : '🌡'}</div>
                 <div className="font-display text-[1.8rem] font-bold text-wheat leading-none">
                    {weatherData && weatherData.length > 0 ? `${Math.round(weatherData[0].tempMax)}°C` : '--'}
                 </div>
                 <div className="text-[0.72rem] text-[#F5EDD8]/55 mt-1 font-bold uppercase tracking-wider">
                    {userProfile?.district || 'India'}
                 </div>
               </>
            )}
          </div>
        </div>
        
        {/* Render the next 6 days if data exists */}
        {weatherData && weatherData.length > 1 && (
          <div className="mt-8 pt-6 border-t border-white/10">
            <h4 className="text-[0.8rem] font-bold uppercase tracking-widest text-[#F5EDD8]/60 mb-4">7-Day Forecast</h4>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
              {weatherData.slice(1).map((day, idx) => (
                <div key={idx} className="bg-white/5 rounded-2xl p-3 min-w-[80px] text-center shrink-0 border border-white/5">
                  <div className="text-[0.7rem] font-bold text-[#F5EDD8]/70 uppercase tracking-wide mb-2">{day.date}</div>
                  <div className="text-[1.8rem] mb-1">{day.icon}</div>
                  <div className="font-bold text-[0.95rem]">{Math.round(day.tempMax)}°</div>
                  <div className="text-[0.65rem] text-[#3b82f6] mt-1 font-semibold">{day.rainChance}% rain</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* TIPS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <div className="bg-fog rounded-[14px] p-[1.2rem] border-l-[4px] border-sprout shadow-sm">
          <div className="text-[1.4rem] mb-2">💡</div>
          <h4 className="font-bold text-[0.9rem] text-soil mb-1">{t('home.tipOfDay')}</h4>
          <p className="text-[0.82rem] text-bark leading-relaxed">{currentTip}</p>
        </div>
        
        <div className="bg-fog rounded-[14px] p-[1.2rem] border-l-[4px] border-wheat shadow-sm">
          <div className="text-[1.4rem] mb-2">📅</div>
          <h4 className="font-bold text-[0.9rem] text-soil mb-1">{t('home.seasonAlert')}</h4>
          <p className="text-[0.82rem] text-bark leading-relaxed">
            In {currentMonth}, {userProfile?.state || 'Indian'} farmers are recommended to focus on soil preparation and organic composting for the upcoming season.
          </p>
        </div>
      </div>

    </div>
  );
}

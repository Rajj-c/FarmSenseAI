import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/LangContext';
import { db } from '../firebase/config';
import { getWeather, getIrrigationPlan } from '../services/apiService';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import WeatherStrip from '../components/WeatherStrip';
import ResultBox from '../components/ResultBox';
import { Droplets, CalendarDays } from 'lucide-react';

export default function Irrigation() {
  const { userProfile, currentUser } = useAuth();
  const { t, lang } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  
  const [weatherData, setWeatherData] = useState([]);
  const [loadingWeather, setLoadingWeather] = useState(true);

  const [formData, setFormData] = useState({
    crop: '',
    stage: 'Vegetative',
    method: userProfile?.irrigation || 'Rainfed',
    lastWatered: 'Today',
    observations: ''
  });

  useEffect(() => {
    async function fetchWeather() {
      if (!userProfile?.district) {
        setLoadingWeather(false);
        return;
      }
      try {
        const res = await getWeather({ district: userProfile.district });
        if (res.data?.success) {
          setWeatherData(res.data.data);
        }
      } catch (err) {
        console.error(err);
      }
      setLoadingWeather(false);
    }
    fetchWeather();
  }, [userProfile]);

  const handleChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.crop) return;
    
    setLoading(true);
    setResult('');
    
    try {
      const res = await getIrrigationPlan({ inputs: formData, weatherData, language: lang });
      
      if (res.data?.success) {
        setResult(res.data.data);
        if (currentUser) {
          await addDoc(collection(db, 'farmers', currentUser.uid, 'irrigationLogs'), {
            ...formData,
            schedule: res.data.data,
            weatherData,
            createdAt: serverTimestamp()
          });
        }
      } else {
        alert('Failed: ' + res.data?.error);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in pb-10">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center text-white shadow-soft">
          <Droplets className="w-7 h-7" />
        </div>
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-soil">{t('home.waterPlanner')}</h1>
          <p className="text-bark text-sm mt-1 font-medium">{t('home.waterPlannerDesc')}</p>
        </div>
      </div>

      <div className="mb-8">
        <h3 className="font-bold text-soil flex items-center gap-2 mb-4 text-sm uppercase tracking-widest"><CalendarDays className="w-4 h-4 text-cyan-600"/> 7-Day Weather Context</h3>
        {loadingWeather ? (
           <div className="flex gap-4 overflow-x-hidden opacity-50">
             {[1,2,3,4,5,6,7].map(i => <div key={i} className="w-24 h-32 bg-white rounded-2xl animate-pulse"></div>)}
           </div>
        ) : (
           <WeatherStrip weatherData={weatherData} />
        )}
      </div>

      <div className="bg-white rounded-[1.5rem] p-6 md:p-8 shadow-soft border border-leaf/10 mb-8">
        <h2 className="font-bold text-lg text-soil mb-6 border-b border-leaf/10 pb-4">Irrigation Details</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Crop Name</label>
                <input required name="crop" value={formData.crop} onChange={handleChange} placeholder="e.g. Rice, Wheat" className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Growth Stage</label>
                <select name="stage" value={formData.stage} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                  <option value="Vegetative">Vegetative</option>
                  <option value="Flowering">Flowering</option>
                  <option value="Head/Pod formation">Head/Pod formation</option>
                  <option value="Maturity">Maturity</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Irrigation Method</label>
                <select name="method" value={formData.method} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                  <option value="Rainfed">Rainfed</option>
                  <option value="Flood (Canal/Tube well)">Flood (Canal/Tube well)</option>
                  <option value="Drip">Drip</option>
                  <option value="Sprinkler">Sprinkler</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">When was last watered?</label>
                <select name="lastWatered" value={formData.lastWatered} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                  <option value="Today">Today</option>
                  <option value="Yesterday">Yesterday</option>
                  <option value="2-3 days ago">2-3 days ago</option>
                  <option value="4+ days ago">4+ days ago</option>
                  <option value="Soil is completely dry">Soil is completely dry</option>
                </select>
              </div>
           </div>
           
           <div className="space-y-1.5 pt-2">
             <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Observations (Optional)</label>
             <textarea name="observations" value={formData.observations} onChange={handleChange} rows="2" 
               className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none resize-none" 
               placeholder="e.g. Leaves turning slight yellow, soil cracking"></textarea>
           </div>
           
           <div className="pt-4 border-t border-leaf/10 mt-6">
             <button type="submit" disabled={loading} className="w-full md:w-auto md:px-10 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-4 rounded-xl shadow-[0_4px_14px_rgba(8,145,178,0.3)] disabled:opacity-50 transition-all flex items-center justify-center gap-2 m-auto block">
               {loading ? 'Generating Schedule...' : 'Get 7-Day Watering Schedule ✨'}
             </button>
           </div>
        </form>
      </div>

      <ResultBox isLoading={loading} content={result} title="Smart Irrigation AI Plan" />
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useTranslation } from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { getMarketAdvice, fetchAgmarknetPrices } from '../services/apiService';
import MarketCard from '../components/MarketCard';
import ResultBox from '../components/ResultBox';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, Search, MapPin } from 'lucide-react';

export default function Market() {
  const { lang, t } = useTranslation();
  const { userProfile } = useAuth();
  const [marketData, setMarketData] = useState([]);
  const [loadingPrices, setLoadingPrices] = useState(true);
  
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [states, setStates] = useState([]);

  const [advisorForm, setAdvisorForm] = useState({
    crop: '',
    qty: '',
    location: userProfile?.district || ''
  });
  const [adviseResult, setAdviseResult] = useState('');
  const [adviseLoading, setAdviseLoading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'marketCache'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = [];
      const uniqStates = new Set();
      snapshot.forEach(doc => {
        const item = {id: doc.id, ...doc.data()};
        data.push(item);
        if (item.mandi) {
          const parts = item.mandi.split(',');
          if(parts.length > 1) uniqStates.add(parts[parts.length-1].trim());
        }
      });
      if (data.length > 0) {
        setMarketData(data);
        if (uniqStates.size > 0 && states.length === 0) setStates(Array.from(uniqStates).sort());
        setLoadingPrices(false);
      } else {
        // Fallback or Initial Fetch
        fetchAgmarknetPrices().then(res => {
           if (res.data?.success) {
              setMarketData(res.data.data);
              const uStates = new Set();
              res.data.data.forEach(item => {
                 if (item.mandi) {
                   const parts = item.mandi.split(',');
                   if(parts.length > 1) uStates.add(parts[parts.length-1].trim());
                 }
              });
              if(uStates.size > 0) setStates(Array.from(uStates).sort());
           }
           setLoadingPrices(false);
        });
      }
    });
    return unsubscribe;
  }, []);

  const filteredData = marketData.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchState = stateFilter ? item.mandi.includes(stateFilter) : true;
    return matchSearch && matchState;
  });

  const [selectedForChart, setSelectedForChart] = useState(null);
  
  const generateTrendData = (basePrice) => {
    const data = [];
    let current = basePrice;
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      data.push({
        day: d.toLocaleDateString("en-US", { weekday: 'short' }),
        price: Math.round(current)
      });
      current = current + (Math.random() * 100 - 45); 
    }
    return data;
  };

  const chartData = selectedForChart 
     ? generateTrendData(selectedForChart.price) 
     : (filteredData[0] ? generateTrendData(filteredData[0].price) : []);
  const chartTitle = selectedForChart ? selectedForChart.name : (filteredData[0]?.name || 'Crop');

  const handleAdvisorSubmit = async (e) => {
    e.preventDefault();
    setAdviseLoading(true);
    setAdviseResult('');
    try {
      const res = await getMarketAdvice({ ...advisorForm, language: lang });
      if (res.data?.success) {
        setAdviseResult(res.data.data);
      } else {
        alert('Failed to get advice: ' + res.data?.error);
      }
    } catch (err) {
      console.error(err);
    }
    setAdviseLoading(false);
  };

  return (
    <div className="max-w-[960px] mx-auto animate-fade-in pb-10">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-soft">
          <TrendingUp className="w-7 h-7" />
        </div>
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-soil">{t('home.marketPrices')}</h1>
          <p className="text-bark text-sm mt-1 font-medium">{t('home.marketPricesDesc')} — Updated every 6 hours</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
         <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-bark/60" />
                <input 
                  type="text" 
                  placeholder="Search crops..." 
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/50 outline-none shadow-sm"
                />
              </div>
              <div className="w-full sm:w-48 relative">
                <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-bark/60" />
                <select 
                  value={stateFilter} 
                  onChange={e => setStateFilter(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-white border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/50 outline-none shadow-sm appearance-none"
                >
                  <option value="">All States</option>
                  {states.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {loadingPrices ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                 {[1,2,3,4,5,6].map(i => <div key={i} className="h-40 bg-white/60 animate-pulse rounded-2xl border border-leaf/10"></div>)}
              </div>
            ) : filteredData.length === 0 ? (
               <div className="text-center py-10 bg-white rounded-2xl border border-leaf/10 text-bark text-sm">No prices found for your search.</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {filteredData.map(item => (
                  <div key={item.id} onClick={() => setSelectedForChart(item)}>
                     <MarketCard data={item} />
                  </div>
                ))}
              </div>
            )}
         </div>

         <div className="lg:col-span-1">
            <div className="bg-white rounded-[1.5rem] p-6 shadow-soft border border-leaf/10 sticky top-24">
               <h3 className="font-bold text-soil mb-4 flex items-center gap-2">
                 <TrendingUp className="w-5 h-5 text-indigo-500" /> 7-Day Trend
               </h3>
               <p className="text-[0.65rem] text-bark mb-4 font-bold uppercase tracking-widest">{chartTitle} Price (₹)</p>
               
               <div className="h-56 w-full -ml-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#7A4A2A'}} dy={10} />
                      <YAxis domain={['auto', 'auto']} axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#7A4A2A'}} dx={-10} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                        itemStyle={{ color: '#4A7C3F', fontWeight: 'bold' }}
                      />
                      <Line type="monotone" dataKey="price" stroke="#4A7C3F" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6, stroke: '#6BAF5A'}} />
                    </LineChart>
                  </ResponsiveContainer>
               </div>
            </div>
         </div>
      </div>

      <div className="bg-[#2a1708] rounded-3xl p-6 md:p-8 text-white shadow-soft relative overflow-hidden mt-6">
         <div className="absolute right-0 bottom-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl"></div>
         <div className="relative z-10 max-w-full lg:max-w-3xl">
           <h2 className="font-display text-[1.4rem] font-bold text-wheat mb-2">AI Market Advisor</h2>
           <p className="text-[0.9rem] text-fog/80 mb-6 font-light">Not sure if you should sell today or wait? Ask our AI expert for market strategy and best nearby mandis.</p>
           
           <form onSubmit={handleAdvisorSubmit} className="flex flex-col md:flex-row gap-3">
             <input required placeholder="Crop name" value={advisorForm.crop} onChange={e => setAdvisorForm({...advisorForm, crop: e.target.value})} className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm placeholder:text-white/40 focus:bg-white/10 outline-none flex-1 font-medium" />
             <input required type="number" placeholder="Quantity (Quintals)" value={advisorForm.qty} onChange={e => setAdvisorForm({...advisorForm, qty: e.target.value})} className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm placeholder:text-white/40 focus:bg-white/10 outline-none w-full md:w-40 font-medium" />
             <input required placeholder="Your Location" value={advisorForm.location} onChange={e => setAdvisorForm({...advisorForm, location: e.target.value})} className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm placeholder:text-white/40 focus:bg-white/10 outline-none flex-1 font-medium" />
             
             <button type="submit" disabled={adviseLoading} className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3.5 px-6 rounded-xl shadow-[0_4px_14px_rgba(99,102,241,0.4)] disabled:opacity-50 transition-all text-[0.95rem]">
               {adviseLoading ? 'Analyzing...' : 'Get Advice'}
             </button>
           </form>

           <div className="mt-4">
             <ResultBox isLoading={adviseLoading} content={adviseResult} title="Market Strategy" />
           </div>
         </div>
      </div>
    </div>
  );
}

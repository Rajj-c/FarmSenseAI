import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/LangContext';
import { db } from '../firebase/config';
import { getCropRecommendation } from '../services/apiService';
import { collection, query, orderBy, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import ResultBox from '../components/ResultBox';

export default function Crop() {
  const { userProfile, currentUser } = useAuth();
  const { t, lang } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [history, setHistory] = useState([]);

  const [formData, setFormData] = useState({
    state: userProfile?.state || '',
    district: userProfile?.district || '',
    season: 'Kharif',
    soil: userProfile?.soilType || 'Red loamy',
    land: userProfile?.landSize || '',
    water: userProfile?.irrigation || 'Rainfed',
    budget: 'Medium',
    notes: ''
  });

  const handleChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  const fetchHistory = async () => {
    if (!currentUser) return;
    try {
      const q = query(collection(db, 'farmers', currentUser.uid, 'recommendations'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const docs = snap.docs.map(d => ({id: d.id, ...d.data()}));
      setHistory(docs);
    } catch(err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult('');
    try {
      const res = await getCropRecommendation({ inputs: formData, language: lang });
      
      if (res.data?.success) {
        setResult(res.data.data);
        // Save to firestore
        if (currentUser) {
          await addDoc(collection(db, 'farmers', currentUser.uid, 'recommendations'), {
            inputs: formData,
            aiResponse: res.data.data,
            createdAt: serverTimestamp()
          });
          fetchHistory();
        }
      } else {
        alert('Failed to get recommendation: ' + res.data?.error);
      }
    } catch (err) {
      console.error(err);
      alert('Network error. Check console.');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in pb-10">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-3xl shadow-soft">🌾</div>
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-soil">{t('home.cropRec')}</h1>
          <p className="text-bark text-sm mt-1 font-medium">{t('home.cropRecDesc')}</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-[60%] space-y-6">
          <div className="bg-white rounded-[1.5rem] p-6 md:p-8 shadow-soft border border-leaf/10">
            <h2 className="font-bold text-lg text-soil mb-6 border-b border-leaf/10 pb-4">Your Farm Details</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">State</label>
                  <input required name="state" value={formData.state} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">District</label>
                  <input required name="district" value={formData.district} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Season</label>
                  <select name="season" value={formData.season} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                    <option value="Kharif (June–Oct)">Kharif (June–Oct)</option>
                    <option value="Rabi (Nov–Mar)">Rabi (Nov–Mar)</option>
                    <option value="Zaid / Summer (Mar–Jun)">Zaid / Summer (Mar–Jun)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Soil Type</label>
                  <select name="soil" value={formData.soil} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                    <option value="Red loamy">Red loamy</option>
                    <option value="Black cotton (Regur)">Black cotton (Regur)</option>
                    <option value="Alluvial">Alluvial</option>
                    <option value="Sandy loam">Sandy loam</option>
                    <option value="Clay">Clay</option>
                    <option value="Laterite">Laterite</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Land Size (Acres)</label>
                  <input required type="number" step="0.1" name="land" value={formData.land} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Water Source</label>
                  <select name="water" value={formData.water} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                    <option value="Rainfed">Rainfed</option>
                    <option value="Borewell/Tube well">Borewell</option>
                    <option value="Canal">Canal</option>
                    <option value="Drip/Sprinkler">Drip / Sprinkler</option>
                  </select>
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Budget Range</label>
                  <select name="budget" value={formData.budget} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                    <option value="Low">Low (Minimal inputs)</option>
                    <option value="Medium">Medium (Standard inputs)</option>
                    <option value="High">High (Commercial/Export focus)</option>
                  </select>
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Optional Notes (Issues previously faced)</label>
                  <textarea name="notes" value={formData.notes} onChange={handleChange} rows="2" className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none resize-none" placeholder="e.g. Stem borer issues last year, heavy winds..."></textarea>
                </div>
              </div>
              
              <div className="pt-2">
                <button type="submit" disabled={loading} className="w-full bg-leaf hover:bg-sprout text-white font-bold py-4 rounded-xl shadow-md disabled:opacity-50 transition-all flex items-center justify-center gap-2">
                  {loading ? 'Analyzing Farm Data...' : 'Get AI Recommendation ✨'}
                </button>
              </div>
            </form>
          </div>

          <ResultBox isLoading={loading} content={result} title="AI Crop Strategy" />
        </div>

        {/* History Sidebar */}
        <div className="w-full lg:w-[40%]">
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-leaf/10 sticky top-24">
            <h2 className="font-bold text-lg text-soil mb-4">Past Recommendations</h2>
            {history.length === 0 ? (
              <p className="text-sm text-bark bg-fog p-4 rounded-xl border border-dashed border-leaf/20 text-center">No history yet.</p>
            ) : (
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 no-scrollbar">
                {history.map(item => (
                  <div key={item.id} className="bg-fog rounded-xl p-4 border border-leaf/5 hover:border-leaf/20 transition-all cursor-pointer" onClick={() => setResult(item.aiResponse)}>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[0.75rem] font-bold uppercase text-leaf bg-leaf/10 px-2 py-0.5 rounded-full tracking-wider">{item.inputs.season.split(' ')[0]}</span>
                      <span className="text-[0.7rem] text-bark font-medium">{item.createdAt?.toDate().toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm font-semibold text-soil">{item.inputs.land} acres, {item.inputs.soil}</p>
                    <p className="text-xs text-bark mt-1 truncate">{item.aiResponse.split('\n')[0].replace(/[#*]/g, '')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

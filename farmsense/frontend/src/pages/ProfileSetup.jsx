import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

export default function ProfileSetup() {
  const { currentUser, userProfile, setUserProfile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  
  const [formData, setFormData] = useState({
    name: userProfile?.name || '',
    state: userProfile?.state || '',
    district: userProfile?.district || '',
    landSize: userProfile?.landSize || '',
    soilType: userProfile?.soilType || 'Red loamy',
    irrigation: userProfile?.irrigation || 'Rainfed',
    language: userProfile?.language || 'en'
  });

  useEffect(() => {
    if (userProfile) {
      setFormData({
        name: userProfile.name || '',
        state: userProfile.state || '',
        district: userProfile.district || '',
        landSize: userProfile.landSize || '',
        soilType: userProfile.soilType || 'Red loamy',
        irrigation: userProfile.irrigation || 'Rainfed',
        language: userProfile.language || 'en'
      });
    }
  }, [userProfile]);

  const handleChange = (e) => {
    setFormData({...formData, [e.target.name]: e.target.value});
  };

  const handleAutoDetect = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    
    setLocating(true);
    setError('');
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const data = await res.json();
          
          if (data && data.address) {
            const state = data.address.state || '';
            let district = data.address.state_district || data.address.county || data.address.city || '';
            district = district.replace(' District', '');
            
            setFormData(prev => ({
              ...prev,
              state: state,
              district: district
            }));
          } else {
            setError('Could not identify location from coordinates.');
          }
        } catch (err) {
          console.error('Geocoding error:', err);
          setError('Failed to reverse geocode location.');
        }
        setLocating(false);
      },
      (err) => {
        console.error('Geolocation error:', err);
        setError('Location permission denied or unavailable. Please enter manually.');
        setLocating(false);
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    
    setLoading(true);
    setError('');
    try {
      const profileData = {
        ...formData,
        email: currentUser.email || '',
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp()
      };
      
      await setDoc(doc(db, 'farmers', currentUser.uid), profileData);
      setUserProfile(profileData);
      navigate('/');
    } catch (err) {
      console.error("Profile set error:", err);
      setError(`Failed to save profile. Reason: ${err.message}`);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in py-8">
      <div className="mb-8 text-center md:text-left">
        <h1 className="font-display text-3xl font-bold text-soil">
          {userProfile ? 'Update Farm Profile' : 'Welcome to FarmSense AI'}
        </h1>
        <p className="text-bark mt-2">
          {userProfile ? 'Update your details below to refine your personalized recommendations.' : "Let's set up your farm profile to get personalized recommendations."}
        </p>
      </div>

      <div className="bg-white rounded-[1.5rem] shadow-soft border border-leaf/10 p-6 md:p-8">
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6">{error}</div>}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-bark">Full Name</label>
              <input required type="text" name="name" value={formData.name} onChange={handleChange} 
                className="w-full px-4 py-3 rounded-xl border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-sm font-medium" 
                placeholder="Ramesh Kumar" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-bark">Preferred Language</label>
              <select name="language" value={formData.language} onChange={handleChange} 
                className="w-full px-4 py-3 rounded-xl border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-sm font-medium">
                <option value="en">English (EN)</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>

            <div className="md:col-span-2 flex justify-start pt-2">
              <button 
                type="button" 
                onClick={handleAutoDetect} 
                disabled={locating}
                className="flex items-center gap-2 text-sm text-leaf font-bold border border-leaf/30 bg-leaf/5 hover:bg-leaf/10 py-2.5 px-4 rounded-xl transition-colors shadow-sm disabled:opacity-50"
              >
                <span>📍</span>
                {locating ? 'Detecting Location...' : 'Auto Detect My Location'}
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-bark">State</label>
              <select required name="state" value={formData.state} onChange={handleChange} 
                className="w-full px-4 py-3 rounded-xl border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-sm font-medium">
                <option value="">Select State</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Andhra Pradesh">Andhra Pradesh</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Punjab">Punjab</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="Rajasthan">Rajasthan</option>
              </select>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-bark">District</label>
              <input required type="text" name="district" value={formData.district} onChange={handleChange} 
                className="w-full px-4 py-3 rounded-xl border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-sm font-medium" 
                placeholder="e.g. Madurai" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-bark">Land Size (Acres)</label>
              <input required type="number" step="0.1" name="landSize" value={formData.landSize} onChange={handleChange} 
                className="w-full px-4 py-3 rounded-xl border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-sm font-medium" 
                placeholder="e.g. 2.5" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-bark">Soil Type</label>
              <select name="soilType" value={formData.soilType} onChange={handleChange} 
                className="w-full px-4 py-3 rounded-xl border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-sm font-medium">
                <option value="Red loamy">Red loamy</option>
                <option value="Black cotton (Regur)">Black cotton (Regur)</option>
                <option value="Alluvial">Alluvial</option>
                <option value="Sandy loam">Sandy loam</option>
                <option value="Clay">Clay</option>
                <option value="Laterite">Laterite</option>
              </select>
            </div>
            
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-bark">Primary Irrigation Method</label>
              <select name="irrigation" value={formData.irrigation} onChange={handleChange} 
                className="w-full px-4 py-3 rounded-xl border border-leaf/20 bg-fog focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none transition-all text-sm font-medium">
                <option value="Rainfed">Rainfed (Dependent on rain)</option>
                <option value="Borewell/Tube well">Borewell / Tube well</option>
                <option value="Canal">Canal</option>
                <option value="Drip/Sprinkler">Drip / Sprinkler</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-leaf/10 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto md:px-10 bg-leaf hover:bg-sprout text-white font-medium py-3.5 rounded-xl shadow-md disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {loading ? 'Saving Profile...' : (userProfile ? 'Update Profile ✨' : 'Complete Setup 🚀')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

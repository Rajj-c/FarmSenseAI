import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/LangContext';
import { collection, query, orderBy, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { getPestDiagnosis } from '../services/apiService';
import ResultBox from '../components/ResultBox';
import { Upload, X, Image as ImageIcon } from 'lucide-react';

export default function Pest() {
  const { currentUser } = useAuth();
  const { t, lang } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [history, setHistory] = useState([]);
  
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);

  const [formData, setFormData] = useState({
    crop: '',
    stage: 'Vegetative',
    damageLocation: 'Leaves',
    spread: 'Small patch',
    symptoms: ''
  });

  const handleChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  const handleImageChange = (e) => {
    if (e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        alert("Image must be smaller than 5MB");
        return;
      }
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImage(null);
    setPreview(null);
  };

  const fetchHistory = async () => {
    if (!currentUser) return;
    try {
      const q = query(collection(db, 'farmers', currentUser.uid, 'diagnoses'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const docs = snap.docs.map(d => ({id: d.id, ...d.data()}));
      setHistory(docs);
    } catch(err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.crop || !formData.symptoms) return;

    setLoading(true);
    setResult('');
    
    try {
      let imageURL = null;
      if (image && currentUser) {
        const storageRef = ref(storage, `diagnoses/${currentUser.uid}/${Date.now()}_${image.name}`);
        await uploadBytes(storageRef, image);
        imageURL = await getDownloadURL(storageRef);
      }

      const res = await getPestDiagnosis({ inputs: formData, imageURL, language: lang });
      
      if (res.data?.success) {
        setResult(res.data.data);
        if (currentUser) {
          // Extract urgency text using regex logic if present (mocked here based on prompt structure)
          const urgencyMatch = res.data.data.match(/Urgency:\s*(Low|Medium|High)/i);
          const urgency = urgencyMatch ? urgencyMatch[1] : 'Medium';

          await addDoc(collection(db, 'farmers', currentUser.uid, 'diagnoses'), {
            ...formData,
            imagePath: imageURL,
            aiResponse: res.data.data,
            urgency,
            createdAt: serverTimestamp()
          });
          fetchHistory();
          removeImage();
          setFormData({...formData, symptoms: ''});
        }
      } else {
        alert('Diagnosis failed: ' + res.data?.error);
      }
    } catch (err) {
      console.error("Diagnosis error:", err);
      alert('Network error. Check console.');
    }
    setLoading(false);
  };

  const UrgencyBadge = ({ level }) => {
    const colors = {
      Low: 'bg-green-100 text-green-700 border-green-200',
      Medium: 'bg-amber-100 text-amber-700 border-amber-200',
      High: 'bg-red-100 text-red-700 border-red-200'
    };
    const c = colors[level] || colors.Medium;
    return <span className={`text-[0.65rem] font-bold uppercase px-2 py-0.5 rounded border tracking-wider ${c}`}>{level}</span>;
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in pb-10">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-400 to-rose-600 flex items-center justify-center text-3xl shadow-soft">🐛</div>
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-soil">{t('home.pestCheck')}</h1>
          <p className="text-bark text-sm mt-1 font-medium">{t('home.pestCheckDesc')}</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-[60%] space-y-6">
          <div className="bg-white rounded-[1.5rem] p-6 md:p-8 shadow-soft border border-leaf/10">
            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Crop Name</label>
                  <input required name="crop" value={formData.crop} onChange={handleChange} placeholder="e.g. Cotton, Tomato" className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Growth Stage</label>
                  <select name="stage" value={formData.stage} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                    <option value="Seedling">Seedling</option>
                    <option value="Vegetative">Vegetative (Growing leaves)</option>
                    <option value="Flowering">Flowering</option>
                    <option value="Fruiting">Fruiting / Pod formation</option>
                    <option value="Near harvest">Near harvest</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Damage Location</label>
                  <select name="damageLocation" value={formData.damageLocation} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                    <option value="Leaves">Leaves</option>
                    <option value="Stem">Stem / Branches</option>
                    <option value="Roots">Roots</option>
                    <option value="Fruits">Fruits / Flowers</option>
                    <option value="Whole plant">Whole plant</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Spread</label>
                  <select name="spread" value={formData.spread} onChange={handleChange} className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none">
                    <option value="1-2 plants">1-2 plants</option>
                    <option value="Small patch">Small patch</option>
                    <option value="Spreading fast">Spreading fast</option>
                    <option value="Most of crop">Most of crop</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark flex justify-between">
                  <span>Describe Symptoms <span className="text-red-500">*</span></span>
                </label>
                <textarea required name="symptoms" value={formData.symptoms} onChange={handleChange} rows="3" 
                  className="w-full px-4 py-3 bg-fog border border-leaf/20 rounded-xl text-sm focus:ring-2 focus:ring-sprout/50 focus:border-leaf outline-none resize-none" 
                  placeholder="e.g. Yellowing of lower leaves, white spots on back of leaves..."></textarea>
              </div>

              <div className="space-y-1.5 pt-2">
                 <label className="text-[0.7rem] font-bold uppercase tracking-widest text-bark">Upload Photo (Optional, helps AI greatly)</label>
                 
                 {!preview ? (
                   <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-leaf/20 border-dashed rounded-xl cursor-pointer bg-fog/50 hover:bg-fog transition-all group">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6 text-leaf/60 group-hover:text-leaf transition-colors">
                          <Upload className="w-6 h-6 mb-2" />
                          <p className="text-sm font-medium">Click to upload image</p>
                          <p className="text-xs mt-1 opacity-70">JPG or PNG (Max. 5MB)</p>
                      </div>
                      <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                   </label>
                 ) : (
                   <div className="relative w-full h-40 rounded-xl border border-leaf/20 overflow-hidden bg-fog/50 flex">
                      <img src={preview} alt="Crop prev" className="h-full w-full object-contain" />
                      <button type="button" onClick={removeImage} className="absolute top-2 right-2 bg-soil/70 hover:bg-red-500 text-white p-1.5 rounded-full backdrop-blur-sm transition-all shadow-sm">
                        <X size={16} />
                      </button>
                   </div>
                 )}
              </div>
              
              <div className="pt-4 border-t border-leaf/10 mt-6">
                <button type="submit" disabled={loading} className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-4 rounded-xl shadow-[0_4px_14px_rgba(244,63,94,0.3)] disabled:opacity-50 transition-all flex items-center justify-center gap-2">
                  {loading ? 'Analyzing Disease...' : 'Diagnose AI ✨'}
                </button>
              </div>
            </form>
          </div>

          <ResultBox isLoading={loading} content={result} title="AI Diagnosis & Treatment Plan" />
        </div>

        {/* History Sidebar */}
        <div className="w-full lg:w-[40%]">
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-leaf/10 sticky top-24">
            <h2 className="font-bold text-lg text-soil mb-4 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-leaf" /> Past Diagnoses
            </h2>
            {history.length === 0 ? (
              <p className="text-sm text-bark bg-fog p-4 rounded-xl border border-dashed border-leaf/20 text-center">No history yet.</p>
            ) : (
              <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-2 no-scrollbar">
                {history.map(item => (
                  <div key={item.id} className="bg-fog rounded-xl p-4 border border-leaf/5 hover:border-leaf/20 transition-all cursor-pointer shadow-sm" onClick={() => setResult(item.aiResponse)}>
                    <div className="flex justify-between items-start mb-2">
                      <UrgencyBadge level={item.urgency || 'Medium'} />
                      <span className="text-[0.7rem] text-bark font-medium">{item.createdAt?.toDate().toLocaleDateString()}</span>
                    </div>
                    <div className="flex gap-3 mt-2">
                      {item.imagePath && (
                         <div className="w-12 h-12 rounded-lg bg-white border border-leaf/10 overflow-hidden shrink-0">
                           <img src={item.imagePath} alt="crop" className="w-full h-full object-cover" />
                         </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-soil">{item.crop}</p>
                        <p className="text-xs text-bark mt-0.5 line-clamp-2 leading-relaxed">{item.aiResponse.split('\n').filter(l => l.length > 10)[0]}</p>
                      </div>
                    </div>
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

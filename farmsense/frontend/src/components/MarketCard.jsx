import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function MarketCard({ data }) {
  return (
    <div className="bg-white border border-leaf/10 rounded-2xl p-5 text-center transition-all hover:-translate-y-1 hover:shadow-soft hover:border-sprout cursor-pointer">
      <div className="text-4xl mb-2">{data.emoji || '🌾'}</div>
      <div className="font-semibold text-[0.95rem] text-soil mb-1">{data.name}</div>
      <div className="font-display text-2xl font-bold text-leaf">₹{data.price}</div>
      <div className="text-xs text-bark mt-1">per {data.unit || 'quintal'}</div>
      
      <div className={`text-xs mt-2 font-semibold flex items-center justify-center gap-1 ${data.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
        {data.change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        ₹{Math.abs(data.change)} vs prev
      </div>
      <div className="text-[0.65rem] text-bark mt-2 uppercase tracking-wide">{data.mandi}</div>
    </div>
  );
}

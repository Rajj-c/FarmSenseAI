import React from 'react';

export default function WeatherStrip({ weatherData }) {
  if (!weatherData || weatherData.length === 0) return null;

  return (
    <div className="flex gap-4 overflow-x-auto pb-2 mb-6 no-scrollbar">
      {weatherData.map((day, idx) => (
        <div key={idx} className="bg-white rounded-2xl p-4 text-center min-w-[100px] shadow-soft flex-shrink-0 animate-fade-in" style={{animationDelay: `${idx * 0.1}s`}}>
          <div className="text-xs text-bark font-semibold uppercase tracking-wider mb-1">{day.date}</div>
          <div className="text-3xl my-2">{day.icon}</div>
          <div className="font-display font-bold text-lg text-soil">{Math.round(day.tempMax)}°</div>
          <div className="text-xs text-blue-500 mt-1">{day.rainChance}% rain</div>
        </div>
      ))}
    </div>
  );
}

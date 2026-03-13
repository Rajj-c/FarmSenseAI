import React, { useState, useEffect } from 'react';
import { Leaf, Loader2 } from 'lucide-react';

export default function ResultBox({ isLoading, content, title }) {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    if (!content || isLoading) {
      setDisplayedText('');
      return;
    }
    
    let i = 0;
    const interval = setInterval(() => {
      setDisplayedText(content.substring(0, i));
      i++;
      if (i > content.length) {
        clearInterval(interval);
      }
    }, 15);
    
    return () => clearInterval(interval);
  }, [content, isLoading]);

  if (!isLoading && !content) return null;

  return (
    <div className={`animate-fade-in mt-6 p-6 rounded-2xl border ${isLoading ? 'bg-white border-leaf/20' : 'bg-gradient-to-br from-[#F0F9EE] to-[#E8F5E4] border-leaf/30 shadow-soft'} transition-all duration-300`}>
      <div className="flex items-center gap-2 mb-4 text-leaf font-semibold">
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>AI is analyzing...</span>
          </>
        ) : (
          <>
            <Leaf className="w-5 h-5 text-sprout" />
            <span>{title || 'AI Insights'}</span>
          </>
        )}
      </div>
      
      {isLoading ? (
        <div className="flex gap-1 loading-bounce text-leaf/60 py-4">
          <div className="w-2 h-2 rounded-full bg-current"></div>
          <div className="w-2 h-2 rounded-full bg-current"></div>
          <div className="w-2 h-2 rounded-full bg-current"></div>
        </div>
      ) : (
        <div className="text-soil leading-relaxed whitespace-pre-wrap font-medium text-[0.95rem]">
          {displayedText}
          {displayedText.length < content.length && <span className="typewriter-cursor text-leaf"></span>}
        </div>
      )}
    </div>
  );
}

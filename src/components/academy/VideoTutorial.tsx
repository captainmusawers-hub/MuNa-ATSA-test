import React, { useState } from 'react';
import { Play } from 'lucide-react';

interface VideoTutorialProps {
  title: string;
  duration: string;
}

export function VideoTutorial({ title, duration }: VideoTutorialProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div className="w-full max-w-lg mx-auto bg-black rounded-lg overflow-hidden relative shadow-lg border border-[#D8DEE9] aspect-video flex flex-col justify-center items-center my-6">
      {isPlaying ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#2E3440] text-[#ECEFF4] p-4 text-center relative">
          <div className="absolute top-2 right-2 text-xs opacity-50 cursor-pointer hover:underline" onClick={() => setIsPlaying(false)}>
            Close Video
          </div>
          <div className="animate-pulse mb-4 text-[#88C0D0]">
            <Play className="w-12 h-12 inline-block mb-2" />
            <p className="text-sm tracking-widest uppercase">Playing Tutorial...</p>
          </div>
          <h3 className="font-bold text-lg">{title}</h3>
          <p className="text-xs opacity-70 mt-2 max-w-sm">
            This module visually demonstrates the concepts and strategies required to succeed.
          </p>
        </div>
      ) : (
        <>
          <div className="absolute inset-0 bg-gradient-to-tr from-[#3B4252] to-[#4C566A] opacity-90 flex items-center justify-center">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at center, #ffffff 1px, transparent 1px)', backgroundSize: '10px 10px' }}></div>
          </div>
          <div className="z-10 flex flex-col items-center text-white p-6 text-center w-full h-full justify-center">
            <button 
              className="w-16 h-16 bg-[#88C0D0] rounded-full flex items-center justify-center mb-4 cursor-pointer hover:bg-[#81A1C1] hover:scale-105 transition-all shadow-lg border-4 border-transparent hover:border-white/20" 
              onClick={() => setIsPlaying(true)}
              aria-label={`Play ${title} tutorial`}
            >
              <Play className="w-8 h-8 ml-1 text-[#2E3440]" />
            </button>
            <h3 className="text-lg font-bold mb-1">{title}</h3>
            <span className="text-xs text-[#E5E9F0] bg-black/40 px-2 py-1 rounded">Video Tutorial • {duration}</span>
          </div>
        </>
      )}
    </div>
  );
}

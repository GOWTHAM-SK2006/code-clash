import React from 'react';

export default function MaintenancePage() {
  return (
    <div
      className="flex items-center justify-center min-h-screen relative"
      style={{ backgroundColor: '#0A0A0C', color: 'white', overflow: 'hidden' }}
    >
      <div className="text-center space-y-8 max-w-2xl px-6">
        <div className="relative inline-block">
          <div className="text-8xl mb-4 relative z-10">🛠️</div>
          <div className="absolute inset-0 bg-orange-500/20 blur-3xl rounded-full"></div>
        </div>

        <div className="space-y-4">
          <h1 className="text-5xl md:text-7xl font-black tracking-tight uppercase italic">
            Under <span className="text-[#FF6B00]">Maintenance</span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl font-medium leading-relaxed max-w-lg mx-auto">
            We're currently fine-tuning the arena for your next legendary battle. CodeClash will be back online shortly.
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 pt-4">
          <div className="w-12 h-px bg-white/10"></div>
          <div className="flex gap-2">
            <div className="w-2 h-2 bg-[#FF6B00] rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-[#FF6B00] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-2 h-2 bg-[#FF6B00] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
          </div>
          <div className="w-12 h-px bg-white/10"></div>
        </div>

        <div className="pt-8">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em]">
            Expected return within 15-30 minutes
          </p>
        </div>
      </div>
    </div>
  );
}


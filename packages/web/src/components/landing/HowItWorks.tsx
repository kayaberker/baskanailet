import React from 'react';

const STEPS = [
  { icon: '📷', step: 'ADIM 1', title: 'Fotoğraf Çek', desc: 'Sorunu belgele, galerinizden seçin.' },
  { icon: '📍', step: 'ADIM 2', title: 'Konumu İşaretle', desc: 'Haritada tam yeri göster.' },
  { icon: '📢', step: 'ADIM 3', title: 'Biz İletelim', desc: 'Belediyeye iletilir, siz takip edersiniz.' },
];

export default function HowItWorks() {
  return (
    <section className="px-6 py-10 bg-[#12122a]">
      <div className="text-center mb-8">
        <p className="text-[#aaa] text-[10px] tracking-[3px] mb-1.5">NASIL ÇALIŞIR?</p>
        <h2 className="text-white text-lg font-bold">3 adımda bildirim yap</h2>
      </div>
      <div className="flex gap-3 items-start overflow-x-auto pb-2">
        {STEPS.map((s, i) => (
          <React.Fragment key={s.step}>
            <div className="flex-1 bg-dark-DEFAULT border border-dark-border rounded-xl p-4 text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-brand to-red-700 rounded-xl flex items-center justify-center text-2xl mx-auto mb-3 shadow-[0_4px_16px_rgba(231,76,60,0.2)]">
                {s.icon}
              </div>
              <p className="text-brand text-[9px] font-bold tracking-wide mb-1.5">{s.step}</p>
              <p className="text-white text-[13px] font-bold mb-1.5">{s.title}</p>
              <p className="text-[#666] text-[11px] leading-relaxed">{s.desc}</p>
            </div>
            {i < STEPS.length - 1 && (
              <div aria-hidden="true" className="text-[#333] text-xl flex-shrink-0 pt-8">→</div>
            )}
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}

const CATS = [
  { icon: '🚧', name: 'Altyapı' }, { icon: '💡', name: 'Elektrik' },
  { icon: '🗑️', name: 'Temizlik' }, { icon: '🚌', name: 'Ulaşım' },
  { icon: '🌳', name: 'Yeşil Alan' }, { icon: '📌', name: 'Diğer' },
];

export default function Categories() {
  return (
    <section className="px-6 py-8 bg-dark-DEFAULT border-t border-white/5">
      <p className="text-[#aaa] text-[10px] tracking-[3px] text-center mb-5">KATEGORİLER</p>
      <div className="grid grid-cols-3 gap-2.5">
        {CATS.map((c) => (
          <div key={c.name} className="bg-dark-card border border-dark-border rounded-xl py-3.5 text-center">
            <div className="text-xl mb-1">{c.icon}</div>
            <div className="text-[#aaa] text-[10px]">{c.name}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SkeletonCard() {
  return (
    <div className="glass-card rounded-3xl p-5 animate-pulse">
      <div className="flex justify-between mb-3.5">
        <div className="h-6 w-24 bg-black/[0.06] rounded-full" />
        <div className="h-6 w-20 bg-black/[0.06] rounded-full" />
      </div>
      <div className="h-6 w-3/4 bg-black/[0.07] rounded-lg mb-2" />
      <div className="h-8 w-1/3 bg-black/[0.07] rounded-lg mb-4" />
      <div className="space-y-2.5 border-t border-slate-200/70 pt-3.5">
        <div className="h-4 w-2/3 bg-black/[0.05] rounded" />
        <div className="h-4 w-1/2 bg-black/[0.05] rounded" />
        <div className="h-4 w-3/4 bg-black/[0.05] rounded" />
      </div>
      <div className="h-11 w-full bg-black/[0.07] rounded-2xl mt-5" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="glass-card rounded-3xl p-10 text-center">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 border border-emerald-500/20 text-[#14532D] flex items-center justify-center mx-auto mb-3.5">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h2 className="text-base font-semibold text-[#111827] tracking-tight mb-1">{title}</h2>
      <p className="text-sm text-[#4B5563] max-w-md mx-auto mb-5 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}

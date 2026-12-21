export default function GlobalLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/90">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-white/20"></div>
          <div className="absolute inset-0 rounded-full border-4 border-coral border-t-transparent animate-spin"></div>
        </div>
        <p className="text-sm font-medium text-white">
          Loading
        </p>
      </div>
    </div>
  );
}

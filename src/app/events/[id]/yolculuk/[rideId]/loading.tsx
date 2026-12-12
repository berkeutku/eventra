// Yolculuk sayfası açılırken anında görünen iskelet.
export default function Loading() {
  return (
    <main className="px-4 py-6 sm:px-6 sm:py-10" aria-busy="true">
      <div className="mx-auto max-w-3xl animate-pulse motion-reduce:animate-none">
        <div className="h-4 w-32 rounded-lg bg-lilac" />
        <div className="mt-5 rounded-3xl bg-white p-6 ring-1 ring-black/5">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-lilac" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-1/2 rounded-lg bg-lilac" />
              <div className="h-4 w-1/3 rounded-lg bg-lilac" />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="h-16 rounded-2xl bg-lilac" />
            <div className="h-16 rounded-2xl bg-lilac" />
            <div className="h-16 rounded-2xl bg-lilac" />
          </div>
        </div>
        <div className="mt-5 h-40 rounded-3xl bg-lilac" />
        <div className="mt-5 h-12 rounded-full bg-lilac" />
        <span role="status" className="sr-only">
          Yükleniyor…
        </span>
      </div>
    </main>
  );
}

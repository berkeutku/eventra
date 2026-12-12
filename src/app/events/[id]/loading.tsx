// Etkinlik sayfası açılırken anında görünen iskelet.
export default function Loading() {
  return (
    <main className="px-4 py-6 sm:px-6 sm:py-10" aria-busy="true">
      <div className="mx-auto max-w-5xl animate-pulse motion-reduce:animate-none">
        <div className="h-4 w-28 rounded-lg bg-lilac" />
        <div className="mt-5 h-52 rounded-3xl bg-lilac sm:h-72" />
        <div className="mt-6 h-8 w-3/4 rounded-xl bg-lilac sm:h-10" />
        <div className="mt-3 flex gap-2">
          <div className="h-7 w-24 rounded-full bg-lilac" />
          <div className="h-7 w-32 rounded-full bg-lilac" />
          <div className="h-7 w-20 rounded-full bg-lilac" />
        </div>
        <div className="mt-6 h-16 rounded-2xl bg-white ring-1 ring-black/5" />
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-3xl bg-white p-5 ring-1 ring-black/5">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-lilac" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/2 rounded-lg bg-lilac" />
                  <div className="h-3 w-1/3 rounded-lg bg-lilac" />
                </div>
              </div>
              <div className="mt-4 h-4 w-2/3 rounded-lg bg-lilac" />
            </div>
          ))}
        </div>
        <span role="status" className="sr-only">
          Yükleniyor…
        </span>
      </div>
    </main>
  );
}

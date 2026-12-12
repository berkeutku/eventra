// Liste sayfaları (panel, bildirimler) açılırken anında görünen iskelet.
export default function Loading() {
  return (
    <main className="px-4 py-6 sm:px-6 sm:py-10" aria-busy="true">
      <div className="mx-auto max-w-3xl animate-pulse motion-reduce:animate-none">
        <div className="h-8 w-1/2 rounded-xl bg-lilac" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5"
            >
              <div className="h-10 w-10 rounded-full bg-lilac" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded-lg bg-lilac" />
                <div className="h-3 w-1/3 rounded-lg bg-lilac" />
              </div>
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

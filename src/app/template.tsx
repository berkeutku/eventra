// Her sayfa geçişinde yeni içerik hafifçe belirir (uygulama hissi).
// Yalnızca filtre gibi adres sorgusu değişince yeniden oynatılmaz.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}

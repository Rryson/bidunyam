"use client";

import { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { useFavoriteStore } from "@/stores/favoriteStore";
import { useUiStore } from "@/stores/uiStore";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface Product {
  _id: string;
  name: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  brand: string;
  category: string;
  rating: number;
  reviewCount: number;
  stock?: number;
  discountPercent?: number;
}

function normalize(data: Product[]): Product[] {
  if (!Array.isArray(data)) return [];
  return data.map((item, i) => ({
    _id: item._id || `p-${i}`,
    name: item.name || "Ürün",
    price: item.price || 0,
    originalPrice: item.originalPrice || item.price || 0,
    imageUrl: item.imageUrl || "",
    brand: item.brand || "Marka",
    category: item.category || "Genel",
    rating: item.rating || 4.0,
    reviewCount: item.reviewCount || 0,
    stock: item.stock ?? 99,
    discountPercent: item.discountPercent || 0,
  }));
}

const SIRALAMA_SECENEKLERI = [
  { value: "featured", label: "Öne Çıkanlar" },
  { value: "price_asc", label: "Fiyat: Artan" },
  { value: "price_desc", label: "Fiyat: Azalan" },
  { value: "rating", label: "En Çok Beğenilen" },
  { value: "new", label: "En Yeni" },
];

const RENK_SECENEK = [
  { color: "#C8D5B9", name: "Adaçayı" },
  { color: "#D4A5A5", name: "Gül" },
  { color: "#A5B8C8", name: "Mavi" },
  { color: "#E8D5B8", name: "Kum" },
];

const SAYFA_BASI = 6;

/* ─── Ürün Kartı ────────────────────────────────────────────────── */
function UrunKarti({ product }: { product: Product }) {
  const addToCart = useCartStore((s) => s.addItem);
  const token = useAuthStore((s) => s.token);
  const isFavorite = useFavoriteStore((s) => s.isFavorite(product._id));
  const toggleFav = useFavoriteStore((s) => s.toggleFavorite);
  const setLoginModalOpen = useUiStore((s) => s.setLoginModalOpen);
  const [added, setAdded] = useState(false);

  const doAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({ productId: product._id, name: product.name, price: product.price, imageUrl: product.imageUrl, quantity: 1, sellerId: "" }, token);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const doFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!token) { setLoginModalOpen(true); return; }
    await toggleFav(product._id, token);
  };

  const hasDiscount = product.originalPrice > product.price;
  const pct = hasDiscount ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col">
      <Link href={`/product/${product._id}`} className="group flex flex-col">
        <div className="relative overflow-hidden rounded-xl bg-[#F5F4F1] aspect-[4/5] mb-3">
          {product.imageUrl
            ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
            : <div className="flex h-full w-full items-center justify-center text-4xl">📦</div>
          }
          {pct >= 10 && (
            <span className="absolute left-2 top-2 rounded bg-[#1C1C1A] px-1.5 py-0.5 text-[10px] font-semibold text-white">-%{pct}</span>
          )}
          <button onClick={doFav}
            className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#6B6B68] opacity-0 transition-all group-hover:opacity-100 hover:text-rose-500">
            <svg className={`h-3.5 w-3.5 ${isFavorite ? "fill-rose-500 text-rose-500" : "fill-none"}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12.001 20.729l-.321-.294C6.4 15.6 3 12.5 3 8.7 3 5.72 5.42 3.3 8.4 3.3c1.73 0 3.39.81 4.45 2.09A6.03 6.03 0 0117.3 3.3C20.28 3.3 22.7 5.72 22.7 8.7c0 3.8-3.4 6.9-8.68 11.74l-.319.289z" />
            </svg>
          </button>
        </div>
        <p className="mb-0.5 text-[12px] font-medium text-[#1C1C1A] line-clamp-1">{product.name}</p>
        <p className="mb-1 text-[11px] text-[#9B9B98]">{product.category} · {product.brand}</p>
        <div className="mb-3 flex items-center gap-2">
          <span className="text-[14px] font-semibold text-[#1C1C1A]">{product.price.toLocaleString("tr-TR")} ₺</span>
          {hasDiscount && <span className="text-[12px] text-[#9B9B98] line-through">{product.originalPrice.toLocaleString("tr-TR")} ₺</span>}
        </div>
      </Link>
      <button onClick={doAdd}
        className={`w-full rounded-lg py-2 text-[12px] font-medium transition-colors ${added ? "bg-[#5B7B6A] text-white" : "border border-[#E8E5E0] bg-white text-[#4A4A47] hover:bg-[#5B7B6A] hover:border-[#5B7B6A] hover:text-white"}`}>
        {added ? "✓ Sepete Eklendi" : "Sepete Ekle"}
      </button>
    </motion.div>
  );
}

/* ─── Kenar Çubuğu ──────────────────────────────────────────────── */
function KenarCubugu({ categories, selectedCats, onToggleCat, priceMax, onPriceMax, selectedColor, onSelectColor }:
  { categories: string[]; selectedCats: string[]; onToggleCat: (c: string) => void; priceMax: number; onPriceMax: (v: number) => void; selectedColor: string | null; onSelectColor: (c: string | null) => void; }) {
  return (
    <aside className="w-full space-y-7 lg:w-52 xl:w-60 shrink-0">
      <div>
        <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#1C1C1A]">Kategori</h3>
        <div className="space-y-2">
          {categories.map((cat) => (
            <label key={cat} className="flex cursor-pointer items-center gap-2.5">
              <input type="checkbox" checked={selectedCats.includes(cat)} onChange={() => onToggleCat(cat)} className="h-3.5 w-3.5 rounded border-[#E8E5E0] accent-[#5B7B6A]" />
              <span className="text-[13px] text-[#4A4A47]">{cat}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#1C1C1A]">Fiyat Aralığı</h3>
        <input type="range" min={0} max={10000} step={100} value={priceMax} onChange={(e) => onPriceMax(Number(e.target.value))} className="w-full accent-[#5B7B6A]" />
        <div className="mt-1 flex justify-between text-[12px] text-[#9B9B98]">
          <span>₺0</span>
          <span>₺{priceMax.toLocaleString("tr-TR")}</span>
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#1C1C1A]">Renk</h3>
        <div className="flex flex-wrap gap-2">
          {RENK_SECENEK.map((sw) => (
            <button key={sw.name} title={sw.name} onClick={() => onSelectColor(selectedColor === sw.color ? null : sw.color)}
              className={`h-6 w-6 rounded-full border-2 transition-all ${selectedColor === sw.color ? "border-[#1C1C1A] scale-110" : "border-transparent"}`}
              style={{ backgroundColor: sw.color }} />
          ))}
        </div>
      </div>
    </aside>
  );
}

/* ─── Shop Sayfası ──────────────────────────────────────────────── */
export default function ShopSayfasi() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [priceMax, setPriceMax] = useState(10000);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  const token = useAuthStore((s) => s.token);
  const fetchFavorites = useFavoriteStore((s) => s.fetchFavorites);

  useEffect(() => {
    apiClient.get("/products?limit=100")
      .then((res) => setProducts(normalize(res?.data?.data?.products || [])))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { if (token) fetchFavorites(token); }, [token, fetchFavorites]);

  const kategoriler = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.category).filter(Boolean))).slice(0, 8);
  }, [products]);

  const toggleKat = (cat: string) => {
    setPage(1);
    setSelectedCats((prev) => prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]);
  };

  const filtrelendi = useMemo(() => {
    let res = [...products];
    if (selectedCats.length > 0) res = res.filter((p) => selectedCats.includes(p.category));
    res = res.filter((p) => p.price <= priceMax);
    switch (sort) {
      case "price_asc": res.sort((a, b) => a.price - b.price); break;
      case "price_desc": res.sort((a, b) => b.price - a.price); break;
      case "rating": res.sort((a, b) => b.rating - a.rating); break;
      case "new": res.reverse(); break;
    }
    return res;
  }, [products, selectedCats, priceMax, sort]);

  const toplamSayfa = Math.max(1, Math.ceil(filtrelendi.length / SAYFA_BASI));
  const sayfaUrunleri = filtrelendi.slice((page - 1) * SAYFA_BASI, page * SAYFA_BASI);

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-12">

        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-[12px] text-[#9B9B98]">
          <Link href="/" className="hover:text-[#1C1C1A] transition-colors">Ana Sayfa</Link>
          <span>›</span>
          <span>Katalog</span>
          <span>›</span>
          <span className="text-[#1C1C1A]">Tüm Ürünler</span>
        </nav>

        {/* Başlık */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-semibold text-[#1C1C1A] md:text-4xl">Bilinçli Yaşam</h1>
          <p className="mt-2 text-[14px] text-[#6B6B68]">
            Bilinçli bir ev için özenle seçilmiş ürünler. Sürdürülebilirlik ve kaliteli tasarımın buluştuğu koleksiyon.
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          <KenarCubugu
            categories={kategoriler}
            selectedCats={selectedCats}
            onToggleCat={toggleKat}
            priceMax={priceMax}
            onPriceMax={(v) => { setPriceMax(v); setPage(1); }}
            selectedColor={selectedColor}
            onSelectColor={setSelectedColor}
          />

          <div className="flex-1">
            {/* Kontrol satırı */}
            <div className="mb-6 flex items-center justify-between">
              <p className="text-[13px] text-[#6B6B68]">
                <span className="font-semibold text-[#1C1C1A]">{filtrelendi.length}</span> ürün listeleniyor
              </p>
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[#9B9B98] uppercase tracking-wider font-medium hidden sm:block">Sırala:</span>
                <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}
                  className="rounded-lg border border-[#E8E5E0] bg-white px-3 py-1.5 text-[13px] text-[#4A4A47] outline-none focus:border-[#5B7B6A] transition-colors">
                  {SIRALAMA_SECENEKLERI.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
                </select>
              </div>
            </div>

            {/* Ürün Izgarası */}
            {loading ? (
              <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-2">
                    <div className="aspect-[4/5] w-full animate-pulse rounded-xl bg-[#F5F4F1]" />
                    <div className="h-3 w-2/3 animate-pulse rounded bg-[#F5F4F1]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-[#F5F4F1]" />
                    <div className="h-8 w-full animate-pulse rounded-lg bg-[#F5F4F1]" />
                  </div>
                ))}
              </div>
            ) : sayfaUrunleri.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <p className="text-4xl mb-3">🔍</p>
                <p className="text-[15px] font-medium text-[#4A4A47] mb-1">Ürün bulunamadı</p>
                <p className="text-[13px] text-[#9B9B98]">Filtrelerinizi değiştirmeyi deneyin.</p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
                  {sayfaUrunleri.map((p) => <UrunKarti key={p._id} product={p} />)}
                </div>
              </AnimatePresence>
            )}

            {/* Sayfalama */}
            {!loading && toplamSayfa > 1 && (
              <div className="mt-10 flex items-center justify-center gap-1.5">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E5E0] bg-white text-[#4A4A47] transition-colors hover:border-[#1C1C1A] disabled:opacity-30">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                </button>
                {Array.from({ length: toplamSayfa }, (_, i) => i + 1)
                  .filter((n) => n === 1 || n === toplamSayfa || Math.abs(n - page) <= 1)
                  .reduce<(number | "...")[]>((acc, n, idx, arr) => {
                    if (idx > 0 && n - (arr[idx - 1] as number) > 1) acc.push("...");
                    acc.push(n);
                    return acc;
                  }, [])
                  .map((item, idx) => item === "..." ? (
                    <span key={`dots-${idx}`} className="flex h-8 w-8 items-center justify-center text-[13px] text-[#9B9B98]">…</span>
                  ) : (
                    <button key={item} onClick={() => setPage(item as number)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border text-[13px] font-medium transition-colors ${page === item ? "border-[#1C1C1A] bg-[#1C1C1A] text-white" : "border-[#E8E5E0] bg-white text-[#4A4A47] hover:border-[#1C1C1A]"}`}>
                      {item}
                    </button>
                  ))}
                <button onClick={() => setPage((p) => Math.min(toplamSayfa, p + 1))} disabled={page === toplamSayfa}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E5E0] bg-white text-[#4A4A47] transition-colors hover:border-[#1C1C1A] disabled:opacity-30">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-20 border-t border-[#E8E5E0] bg-[#FAFAF8]">
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div>
              <p className="mb-2 text-[15px] font-semibold text-[#1C1C1A]">bi<strong>Dünya</strong></p>
              <p className="text-[13px] leading-relaxed text-[#6B6B68]">Bilinçli ve özenli nesneleri evinize taşıyoruz.</p>
            </div>
            <div>
              <h4 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#1C1C1A]">Hızlı Linkler</h4>
              <ul className="space-y-2 text-[13px] text-[#6B6B68]">
                {["Hakkımızda", "Sürdürülebilirlik Raporu", "İletişim"].map((l) => (
                  <li key={l}><a href="#" className="hover:text-[#1C1C1A] transition-colors">{l}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#1C1C1A]">Müşteri Hizmetleri</h4>
              <ul className="space-y-2 text-[13px] text-[#6B6B68]">
                {["Kargo Politikası", "İade & Değişim", "Zanaatkârlarımız"].map((l) => (
                  <li key={l}><a href="#" className="hover:text-[#1C1C1A] transition-colors">{l}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#1C1C1A]">Bültene Katılın</h4>
              <p className="mb-3 text-[13px] text-[#6B6B68] leading-relaxed">Kampanya ve yeni ürünlerden haberdar olun.</p>
              <div className="flex gap-2">
                <input type="email" placeholder="E-posta adresiniz" className="flex-1 rounded-lg border border-[#E8E5E0] bg-white px-3 py-2 text-[13px] outline-none placeholder:text-[#9B9B98] focus:border-[#5B7B6A] transition-colors min-w-0" />
                <button className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#5B7B6A] text-white hover:bg-[#4A6857] transition-colors">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            </div>
          </div>
          <div className="mt-10 border-t border-[#E8E5E0] pt-6 text-center text-[12px] text-[#9B9B98]">
            © 2024 biDünya. Tüm hakları saklıdır.
          </div>
        </div>
      </footer>
    </div>
  );
}

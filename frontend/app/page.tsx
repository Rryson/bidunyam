"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { useFavoriteStore } from "@/stores/favoriteStore";
import { useUiStore } from "@/stores/uiStore";
import { motion, AnimatePresence } from "framer-motion";

interface Product {
  _id: string;
  name: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  imageUrl: string;
  brand: string;
  category: string;
  rating: number;
  reviewCount: number;
  stock?: number;
}

function normalizeProducts(data: Product[]): Product[] {
  if (!Array.isArray(data) || !data.length) return [];
  return data.map((item, i) => ({
    _id: item._id || `p-${i}`,
    name: item.name || "Ürün",
    price: item.price || 0,
    originalPrice: item.originalPrice || item.price || 0,
    discountPercent: item.discountPercent || 0,
    imageUrl: item.imageUrl || "",
    brand: item.brand || "Marka",
    category: item.category || "Genel",
    rating: item.rating || 4.0,
    reviewCount: item.reviewCount || 0,
    stock: item.stock ?? 99,
  }));
}

/* ─── Ürün Kartı ────────────────────────────────────────────────── */
function ProductCard({ product }: { product: Product }) {
  const addToCart = useCartStore((s) => s.addItem);
  const token = useAuthStore((s) => s.token);
  const toggleFavoriteInStore = useFavoriteStore((s) => s.toggleFavorite);
  const isFavorite = useFavoriteStore((s) => s.isFavorite(product._id));
  const setLoginModalOpen = useUiStore((s) => s.setLoginModalOpen);
  const [added, setAdded] = useState(false);

  const doAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({ productId: product._id, name: product.name, price: product.price, imageUrl: product.imageUrl, quantity: 1, sellerId: "" }, token);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const toggleFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!token) { setLoginModalOpen(true); return; }
    await toggleFavoriteInStore(product._id, token);
  };

  const hasDiscount = product.originalPrice > product.price;
  const pct = hasDiscount ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;

  return (
    <Link href={`/product/${product._id}`} className="group flex flex-col">
      <div className="relative overflow-hidden rounded-lg bg-[#F5F4F1] aspect-square mb-3">
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
          : <div className="flex h-full w-full items-center justify-center text-3xl text-[#9B9B98]">📦</div>
        }
        {pct >= 10 && (
          <span className="absolute left-2 top-2 rounded bg-[#1C1C1A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
            -%{pct}
          </span>
        )}
        <button onClick={toggleFav} className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#6B6B68] transition-colors hover:text-rose-500">
          <svg className={`h-3.5 w-3.5 ${isFavorite ? "fill-rose-500 text-rose-500" : "fill-none"}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12.001 20.729l-.321-.294C6.4 15.6 3 12.5 3 8.7 3 5.72 5.42 3.3 8.4 3.3c1.73 0 3.39.81 4.45 2.09A6.03 6.03 0 0117.3 3.3C20.28 3.3 22.7 5.72 22.7 8.7c0 3.8-3.4 6.9-8.68 11.74l-.319.289z" />
          </svg>
        </button>
        <div className="absolute inset-x-0 bottom-0 translate-y-full transition-transform duration-200 group-hover:translate-y-0">
          <button onClick={doAdd} className={`w-full py-2.5 text-[12px] font-semibold transition-colors ${added ? "bg-[#5B7B6A] text-white" : "bg-[#1C1C1A] text-white hover:bg-[#5B7B6A]"}`}>
            {added ? "✓ Sepete Eklendi" : "Sepete Ekle"}
          </button>
        </div>
      </div>
      <p className="mb-0.5 text-[11px] text-[#9B9B98]">{product.brand} · {product.category}</p>
      <p className="mb-1 text-[13px] font-medium text-[#1C1C1A] line-clamp-2 leading-snug">{product.name}</p>
      <div className="flex items-center gap-2">
        <span className="text-[13px] font-semibold text-[#1C1C1A]">{product.price.toLocaleString("tr-TR")} ₺</span>
        {hasDiscount && <span className="text-[12px] text-[#9B9B98] line-through">{product.originalPrice.toLocaleString("tr-TR")} ₺</span>}
      </div>
    </Link>
  );
}

/* ─── Yeni Gelenler Rafı ────────────────────────────────────────── */
function YeniGelenlerRafi({ products }: { products: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const check = () => {
    if (!ref.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = ref.current;
    setCanLeft(scrollLeft > 0);
    setCanRight(scrollLeft + clientWidth < scrollWidth - 4);
  };

  useEffect(() => {
    check();
    const el = ref.current;
    el?.addEventListener("scroll", check);
    return () => el?.removeEventListener("scroll", check);
  }, [products]);

  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * 260, behavior: "smooth" });

  if (!products.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif text-[#1C1C1A] md:text-3xl">Yeni Gelenler</h2>
          <p className="mt-1 text-[13px] text-[#9B9B98]">Raflarımıza yeni eklenen ürünleri keşfedin.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => scroll(-1)} disabled={!canLeft} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E5E0] bg-white text-[#4A4A47] transition-colors hover:border-[#1C1C1A] disabled:opacity-30">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button onClick={() => scroll(1)} disabled={!canRight} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E5E0] bg-white text-[#4A4A47] transition-colors hover:border-[#1C1C1A] disabled:opacity-30">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
      <div ref={ref} className="flex gap-5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((p) => (
          <div key={p._id} className="w-48 shrink-0 md:w-52">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Kategori Görselleri ───────────────────────────────────────── */
const KATEGORILER = [
  { name: "Doğal Dokular", sub: "Sürdürülebilir Yaşam", img: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80" },
  { name: "Sağlık & Wellness", sub: "Aromaterapi", img: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=400&q=80" },
  { name: "Mutfak", sub: "Sofra Ürünleri", img: "https://images.unsplash.com/photo-1556909211-36987daf7b4d?w=400&q=80" },
];

function KategoriGrid() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 md:px-8 md:pb-16">
      <div className="mb-5 flex items-baseline justify-between">
        <div>
          <h2 className="text-2xl font-serif text-[#1C1C1A] md:text-3xl">Öne Çıkan Kategoriler</h2>
          <p className="mt-1 text-[13px] text-[#9B9B98]">Bilinçli yaşam için özenle seçilmiş ürün grupları.</p>
        </div>
        <Link href="/shop" className="text-[13px] font-medium text-[#5B7B6A] hover:underline">Tümünü Gör →</Link>
      </div>
      <div className="grid grid-cols-3 grid-rows-2 gap-3 h-[360px] md:h-[400px]">
        <div className="col-span-2 row-span-2 relative overflow-hidden rounded-xl group cursor-pointer">
          <img src={KATEGORILER[0].img} alt={KATEGORILER[0].name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4">
            <p className="text-lg font-serif text-white font-semibold leading-tight">{KATEGORILER[0].name}</p>
            <p className="text-[12px] text-white/80 mt-0.5">{KATEGORILER[0].sub}</p>
          </div>
        </div>
        {KATEGORILER.slice(1).map((cat) => (
          <div key={cat.name} className="relative overflow-hidden rounded-xl group cursor-pointer bg-[#F5F4F1]">
            <img src={cat.img} alt={cat.name} className="h-full w-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
            <div className="absolute bottom-3 left-3">
              <p className="text-sm font-medium text-white">{cat.name}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Footer ────────────────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="border-t border-[#E8E5E0] bg-[#FAFAF8]">
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <p className="mb-2 text-xl font-semibold text-[#1C1C1A]">bi<strong>Dünya</strong></p>
            <p className="mb-4 text-[13px] leading-relaxed text-[#6B6B68]">
              Özenle seçilmiş, bilinçli üretim ürünleri. Dünyanın en iyilerini kapınıza kadar getiriyoruz.
            </p>
            <div className="flex gap-3">
              {["instagram", "pinterest", "facebook"].map((s) => (
                <a key={s} href="#" className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E5E0] text-[#9B9B98] transition-colors hover:border-[#1C1C1A] hover:text-[#1C1C1A]">
                  <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069z" />
                  </svg>
                </a>
              ))}
            </div>
          </div>
          <div>
            <h4 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#1C1C1A]">Alışveriş</h4>
            <ul className="space-y-2.5 text-[13px] text-[#6B6B68]">
              {["Hakkımızda", "Kargo Politikası", "İade & Değişim"].map((l) => (
                <li key={l}><a href="#" className="hover:text-[#1C1C1A] transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#1C1C1A]">İletişim</h4>
            <ul className="space-y-2.5 text-[13px] text-[#6B6B68]">
              {["Bize Ulaşın", "Sürdürülebilirlik Raporu", "Toptan Satış"].map((l) => (
                <li key={l}><a href="#" className="hover:text-[#1C1C1A] transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#1C1C1A]">Bülten</h4>
            <p className="mb-3 text-[13px] text-[#6B6B68] leading-relaxed">Kampanyalar ve yeni ürünlerden ilk siz haberdar olun.</p>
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
  );
}

/* ─── Ana Sayfa ─────────────────────────────────────────────────── */
export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const token = useAuthStore((s) => s.token);
  const fetchFavorites = useFavoriteStore((s) => s.fetchFavorites);

  useEffect(() => {
    apiClient.get("/products?limit=80")
      .then((res) => setProducts(normalizeProducts(res?.data?.data?.products || [])))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { if (token) fetchFavorites(token); }, [token, fetchFavorites]);

  const yeniGelenler = useMemo(() => [...products].reverse().slice(0, 20), [products]);

  return (
    <div className="min-h-screen bg-[#FAFAF8]">

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="relative h-[480px] md:h-[560px] lg:h-[620px]">
          <img
            src="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1600&q=85"
            alt="Her Köşede Huzur"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-transparent" />
          <div className="absolute inset-0 flex items-center">
            <div className="mx-auto w-full max-w-7xl px-4 md:px-8">
              <div className="max-w-lg">
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7 }}
                  className="mb-4 font-serif text-4xl font-semibold leading-tight text-white md:text-5xl lg:text-[52px]"
                >
                  Her Köşede Huzuru Keşfedin
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.15 }}
                  className="mb-7 text-[14px] leading-relaxed text-white/80 md:text-[15px]"
                >
                  Sürdürülebilir el işçiliği ile sade minimalist tasarımın buluştuğu koleksiyonumuzu keşfedin. Özenle seçilmiş ürünler, kaliteli yaşam için.
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.3 }}
                  className="flex flex-wrap gap-3"
                >
                  <Link href="/shop" className="rounded-full border border-white px-6 py-2.5 text-[13px] font-medium text-white transition-all hover:bg-white hover:text-[#1C1C1A]">
                    Koleksiyonu Keşfet
                  </Link>
                  <button className="flex items-center gap-2 px-6 py-2.5 text-[13px] font-medium text-white/90 transition-colors hover:text-white">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-white/10">
                      <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                    </span>
                    Hikayemizi İzle
                  </button>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategoriler */}
      <KategoriGrid />

      {/* Yeni Gelenler */}
      {!loading && yeniGelenler.length > 0 && <YeniGelenlerRafi products={yeniGelenler} />}

      {/* Footer */}
      <Footer />
    </div>
  );
}

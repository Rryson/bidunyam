"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { useFavoriteStore } from "@/stores/favoriteStore";
import { useUiStore } from "@/stores/uiStore";
import Link from "next/link";

interface VariantGroup {
  name: string;
  type: "COLOR" | "SIZE" | "CUSTOM";
  values: Array<{ label: string; price: number; stock: number; }>;
}

interface ExtraService {
  name: string;
  price: number;
  description?: string;
}

interface Product {
  _id: string;
  name: string;
  description: string;
  shortDescription?: string;
  bulletPoints?: string[];
  price: number;
  originalPrice: number;
  discountPercent: number;
  stock: number;
  imageUrl: string;
  imageUrls?: string[];
  brand: string;
  category: string;
  rating: number;
  reviewCount: number;
  variants?: VariantGroup[];
  extraServices?: ExtraService[];
}

function buildCartKey(productId: string, sv: Record<string, string>, ss: ExtraService[]) {
  return `${productId}:${Object.entries(sv).map(([k, v]) => `${k}=${v}`).sort().join("|")}:${ss.map((s) => s.name).sort().join("|")}`;
}

function Yildizlar({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} className={`h-3.5 w-3.5 ${s <= Math.round(rating) ? "text-amber-400" : "text-[#E8E5E0]"}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

const RENK_KODLARI: Record<string, string> = {
  "Nane Yeşili": "#A8C8B8",
  "Soft Mint": "#A8C8B8",
  "Lavanta": "#C4B5D4",
  "Lavender": "#C4B5D4",
  "Gül Tozu": "#D4A5A5",
  "Dusty Rose": "#D4A5A5",
  "Adaçayı Yeşili": "#8FAF8E",
  "Sage Green": "#8FAF8E",
  "Krem": "#F0E8D8",
  "Cream": "#F0E8D8",
  "Antrasit": "#4A4A4A",
  "Charcoal": "#4A4A4A",
};

export default function UrunDetay() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [selectedServices, setSelectedServices] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const token = useAuthStore((s) => s.token);
  const toggleFavoriteInStore = useFavoriteStore((s) => s.toggleFavorite);
  const isFavorite = useFavoriteStore((s) => s.isFavorite);
  const setLoginModalOpen = useUiStore((s) => s.setLoginModalOpen);

  const handleToggleFavorite = async () => {
    if (!token) { setLoginModalOpen(true); return; }
    if (!product) return;
    setFavLoading(true);
    await toggleFavoriteInStore(product._id, token);
    setFavLoading(false);
  };

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await apiClient.get(`/products/${id}`);
        const p: Product = res.data.data;
        setProduct(p);
        const init: Record<string, string> = {};
        (p.variants || []).forEach((g) => { if (g.values?.length) init[g.name] = g.values[0].label; });
        setSelectedVariants(init);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    if (id) fetch_();
  }, [id]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const imgs = product.imageUrls?.filter(Boolean) ?? [];
    return imgs.length > 0 ? imgs : [product.imageUrl].filter(Boolean);
  }, [product]);

  const activeServices = useMemo(() => {
    if (!product?.extraServices?.length) return [] as ExtraService[];
    return product.extraServices.filter((s) => selectedServices[s.name]);
  }, [product, selectedServices]);

  const finalPrice = useMemo(() => {
    if (!product) return 0;
    const variantPrice = (product.variants || []).reduce((sum, g) => {
      const sel = g.values.find((v) => v.label === selectedVariants[g.name]);
      return sum + (sel?.price || 0);
    }, 0);
    const svcTotal = activeServices.reduce((sum, s) => sum + (s.price || 0), 0);
    return (variantPrice > 0 ? variantPrice : product.price) + svcTotal;
  }, [product, activeServices, selectedVariants]);

  const effectiveStock = useMemo(() => {
    if (!product) return 0;
    const stocks = (product.variants || []).map((g) => {
      const sel = g.values.find((v) => v.label === selectedVariants[g.name]);
      return sel?.stock || 0;
    }).filter((c) => c > 0);
    if (!stocks.length) return product.stock || 0;
    return Math.min(product.stock || 0, ...stocks);
  }, [product, selectedVariants]);

  const handleAddToCart = async () => {
    if (!product) return;
    const cartKey = buildCartKey(product._id, selectedVariants, activeServices);
    await addItem({ ...product, price: finalPrice, imageUrl: gallery[selectedImageIndex] || product.imageUrl, cartKey, selectedVariant: selectedVariants, selectedServices: activeServices }, token);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
        <div className="flex flex-col gap-10 md:flex-row">
          <div className="w-full md:w-1/2 space-y-3">
            <div className="aspect-square w-full rounded-xl bg-[#F5F4F1] animate-pulse" />
            <div className="grid grid-cols-4 gap-2">
              {[0,1,2,3].map(i=><div key={i} className="aspect-square rounded-lg bg-[#F5F4F1] animate-pulse"/>)}
            </div>
          </div>
          <div className="w-full md:w-1/2 space-y-4">
            <div className="h-4 w-32 rounded bg-[#F5F4F1] animate-pulse" />
            <div className="h-10 w-2/3 rounded bg-[#F5F4F1] animate-pulse" />
            <div className="h-20 w-full rounded bg-[#F5F4F1] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return <div className="py-24 text-center text-[#6B6B68]">Ürün bulunamadı.</div>;

  const colorGroup = product.variants?.find((g) => g.type === "COLOR");
  const sizeGroup = product.variants?.find((g) => g.type === "SIZE");
  const otherGroups = product.variants?.filter((g) => g.type !== "COLOR" && g.type !== "SIZE") || [];

  const hasDiscount = product.originalPrice > product.price;
  const discountPct = hasDiscount ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">

        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-[12px] text-[#9B9B98]">
          <Link href="/" className="hover:text-[#1C1C1A] transition-colors">Ana Sayfa</Link>
          <span>›</span>
          <Link href="/shop" className="hover:text-[#1C1C1A] transition-colors">Koleksiyonlar</Link>
          <span>›</span>
          <span className="text-[#1C1C1A]">{product.name}</span>
        </nav>

        <div className="flex flex-col gap-10 lg:flex-row lg:gap-16">

          {/* Sol: Galeri */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full lg:w-1/2">
            <div className="overflow-hidden rounded-xl bg-[#F5F4F1] aspect-square">
              <img src={gallery[selectedImageIndex] || product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5">
                {gallery.slice(0, 4).map((img, idx) => (
                  <button key={idx} onClick={() => setSelectedImageIndex(idx)} className={`overflow-hidden rounded-lg aspect-square border-2 transition-colors ${selectedImageIndex === idx ? "border-[#5B7B6A]" : "border-transparent"}`}>
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Sağ: Detaylar */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="w-full lg:w-1/2">

            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-widest text-[#9B9B98]">
              {product.brand} · El Yapımı & Özel Üretim
            </span>

            <h1 className="mb-3 font-serif text-3xl font-semibold text-[#1C1C1A] leading-tight md:text-4xl">
              {product.name}
            </h1>

            {/* Değerlendirmeler */}
            <div className="mb-4 flex items-center gap-2">
              <Yildizlar rating={product.rating} />
              <span className="text-[12px] text-[#9B9B98]">({product.reviewCount} Değerlendirme)</span>
            </div>

            {/* Fiyat */}
            <div className="mb-5 flex items-baseline gap-3">
              <span className="text-3xl font-semibold text-[#1C1C1A]">
                {finalPrice.toLocaleString("tr-TR")} ₺
              </span>
              {hasDiscount && (
                <>
                  <span className="text-[15px] text-[#9B9B98] line-through">{product.originalPrice.toLocaleString("tr-TR")} ₺</span>
                  <span className="rounded bg-[#5B7B6A]/10 px-2 py-0.5 text-[12px] font-semibold text-[#5B7B6A]">%{discountPct} indirim</span>
                </>
              )}
            </div>

            {/* Açıklama */}
            <p className="mb-6 text-[14px] leading-relaxed text-[#6B6B68]">
              {product.shortDescription || product.description}
            </p>

            {/* Özellikler */}
            {product.bulletPoints?.length ? (
              <div className="mb-6">
                {product.bulletPoints.slice(0, 4).map((bp) => (
                  <div key={bp} className="flex items-start gap-2 mb-1.5">
                    <svg className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B7B6A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    <span className="text-[13px] text-[#4A4A47]">{bp}</span>
                  </div>
                ))}
              </div>
            ) : null}

            {/* Renk Seçimi */}
            {colorGroup && (
              <div className="mb-5">
                <p className="mb-2.5 text-[13px] font-medium text-[#1C1C1A]">Renk Seçin</p>
                <div className="flex flex-wrap gap-2">
                  {colorGroup.values.map((v) => (
                    <button key={v.label} onClick={() => setSelectedVariants((prev) => ({ ...prev, [colorGroup.name]: v.label }))}
                      className={`rounded-full px-4 py-1.5 text-[12px] font-medium transition-all border ${selectedVariants[colorGroup.name] === v.label ? "border-[#1C1C1A] bg-[#1C1C1A] text-white" : "border-[#E8E5E0] bg-white text-[#4A4A47] hover:border-[#1C1C1A]"}`}>
                      {RENK_KODLARI[v.label] && <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full border border-white/50 align-middle" style={{ backgroundColor: RENK_KODLARI[v.label] }} />}
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Beden Seçimi */}
            {sizeGroup && (
              <div className="mb-5">
                <p className="mb-2.5 text-[13px] font-medium text-[#1C1C1A]">Beden Seçin</p>
                <div className="flex gap-2">
                  {sizeGroup.values.map((v) => (
                    <button key={v.label} onClick={() => setSelectedVariants((prev) => ({ ...prev, [sizeGroup.name]: v.label }))}
                      className={`h-9 min-w-9 px-3 rounded-lg border text-[13px] font-medium transition-all ${selectedVariants[sizeGroup.name] === v.label ? "border-[#1C1C1A] bg-[#1C1C1A] text-white" : "border-[#E8E5E0] bg-white text-[#4A4A47] hover:border-[#1C1C1A]"}`}>
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Diğer Varyantlar */}
            {otherGroups.map((group) => (
              <div key={group.name} className="mb-5">
                <p className="mb-2.5 text-[13px] font-medium text-[#1C1C1A]">{group.name}</p>
                <div className="flex flex-wrap gap-2">
                  {group.values.map((v) => (
                    <button key={v.label} onClick={() => setSelectedVariants((prev) => ({ ...prev, [group.name]: v.label }))}
                      className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-all ${selectedVariants[group.name] === v.label ? "border-[#1C1C1A] bg-[#1C1C1A] text-white" : "border-[#E8E5E0] bg-white text-[#4A4A47] hover:border-[#1C1C1A]"}`}>
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Ek Hizmetler */}
            {(product.extraServices || []).length > 0 && (
              <div className="mb-5">
                <p className="mb-2.5 text-[13px] font-medium text-[#1C1C1A]">Ek Hizmetler</p>
                <div className="space-y-2">
                  {product.extraServices!.map((svc) => {
                    const checked = !!selectedServices[svc.name];
                    return (
                      <button key={svc.name} onClick={() => setSelectedServices((prev) => ({ ...prev, [svc.name]: !prev[svc.name] }))}
                        className={`w-full rounded-lg border p-3 text-left text-[13px] transition-all ${checked ? "border-[#5B7B6A] bg-[#EEF3EF]" : "border-[#E8E5E0] bg-white hover:border-[#1C1C1A]"}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[#1C1C1A]">{svc.name}</span>
                          <span className="text-[#5B7B6A] font-semibold">+{svc.price.toLocaleString("tr-TR")} ₺</span>
                        </div>
                        {svc.description && <p className="mt-0.5 text-[11px] text-[#9B9B98]">{svc.description}</p>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stok uyarısı */}
            {effectiveStock > 0 && effectiveStock <= 5 && (
              <p className="mb-4 text-[12px] font-medium text-amber-600">⚡ Son {effectiveStock} adet kaldı!</p>
            )}
            {effectiveStock === 0 && (
              <p className="mb-4 text-[12px] font-medium text-red-500">⚠ Bu ürün şu an stokta yok.</p>
            )}

            {/* Sepete Ekle / Favorilere Ekle */}
            <div className="flex flex-col gap-3 mt-6">
              <button onClick={handleAddToCart} disabled={effectiveStock === 0}
                className={`flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-[14px] font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${added ? "bg-[#4A6857] text-white" : "bg-[#5B7B6A] text-white hover:bg-[#4A6857] active:scale-[0.99]"}`}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {added ? "✓ Sepete Eklendi" : "Sepete Ekle"}
              </button>
              <motion.button
                onClick={handleToggleFavorite}
                disabled={favLoading}
                whileTap={{ scale: 0.97 }}
                className={`flex w-full items-center justify-center gap-2 rounded-xl border py-3.5 text-[14px] font-medium transition-colors disabled:opacity-60 ${
                  product && isFavorite(product._id)
                    ? "border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100"
                    : "border-[#E8E5E0] text-[#4A4A47] hover:border-rose-300 hover:text-rose-500"
                }`}
              >
                <motion.svg
                  animate={product && isFavorite(product._id) ? { scale: [1, 1.3, 1] } : {}}
                  transition={{ duration: 0.3 }}
                  className={`h-4 w-4 ${product && isFavorite(product._id) ? "fill-rose-500 text-rose-500" : "fill-none"}`}
                  viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12.001 20.729l-.321-.294C6.4 15.6 3 12.5 3 8.7 3 5.72 5.42 3.3 8.4 3.3c1.73 0 3.39.81 4.45 2.09A6.03 6.03 0 0117.3 3.3C20.28 3.3 22.7 5.72 22.7 8.7c0 3.8-3.4 6.9-8.68 11.74l-.319.289z" />
                </motion.svg>
                {product && isFavorite(product._id) ? "Favorilerimden Çıkar" : "Favorilere Ekle"}
              </motion.button>
            </div>

            {/* Güven rozetleri */}
            <div className="mt-6 flex flex-wrap gap-4 border-t border-[#E8E5E0] pt-5">
              {[
                { icon: "🌿", label: "Doğal & Sürdürülebilir Malzeme" },
                { icon: "📦", label: "Plastik İçermeyen Paketleme" },
                { icon: "🚚", label: "Ücretsiz Kargo (500₺ üzeri)" },
                { icon: "↩️", label: "30 Gün İade Garantisi" },
              ].map((b) => (
                <div key={b.label} className="flex items-center gap-1.5 text-[12px] text-[#6B6B68]">
                  <span>{b.icon}</span>
                  <span>{b.label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Ürün Açıklaması ─────────────────────────────────── */}
        {product.description && (
          <div className="mt-12 border-t border-[#E8E5E0] pt-10">
            <h2 className="mb-4 font-serif text-2xl font-semibold text-[#1C1C1A]">Ürün Açıklaması</h2>
            <div className="prose prose-sm max-w-none text-[14px] leading-relaxed text-[#4A4A47] whitespace-pre-line">
              {product.description}
            </div>
          </div>
        )}

        {/* ── Değerlendirmeler ────────────────────────────────── */}
        <ReviewSection productId={product._id} rating={product.rating} reviewCount={product.reviewCount} token={token} />
      </div>
    </div>
  );
}

/* ─── Yorum Bölümü ───────────────────────────────────────────────── */
interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
}

const SAMPLE_REVIEWS: Review[] = [
  { id: "1", author: "Ayşe K.", rating: 5, date: "12 Mayıs 2026", comment: "Ürün fotoğraftakiyle birebir aynı. Kalitesi gerçekten çok iyi, eve geldiğinde ambalajı bile güzeldi. Kesinlikle tavsiye ederim!" },
  { id: "2", author: "Mehmet T.", rating: 4, date: "8 Mayıs 2026", comment: "Genel olarak memnunum. Kargo hızlı geldi, ürün sağlam paketlenmişti. Küçük bir renk farkı var ama bu beni pek etkilemedi." },
  { id: "3", author: "Zeynep A.", rating: 5, date: "2 Mayıs 2026", comment: "Harika bir ürün! Doğal malzemelerden yapılmış olması en beğendiğim özelliği. Birkaç arkadaşıma da önerdim." },
];

function YildizSecici({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1,2,3,4,5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          className="transition-transform hover:scale-110"
        >
          <svg className={`h-6 w-6 ${s <= (hover || value) ? "text-amber-400" : "text-[#E8E5E0]"}`} fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

function ReviewSection({ productId, rating, reviewCount, token }: { productId: string; rating: number; reviewCount: number; token: string | null }) {
  const [reviews, setReviews] = useState<Review[]>(SAMPLE_REVIEWS);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const setLoginModalOpen = useUiStore((s) => s.setLoginModalOpen);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) { setLoginModalOpen(true); return; }
    if (!newComment.trim() || !newAuthor.trim()) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));
    const newReview: Review = {
      id: Date.now().toString(),
      author: newAuthor,
      rating: newRating,
      date: new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }),
      comment: newComment,
    };
    setReviews((prev) => [newReview, ...prev]);
    setNewComment("");
    setNewAuthor("");
    setNewRating(5);
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : rating.toFixed(1);

  return (
    <div className="mt-12 border-t border-[#E8E5E0] pt-10">
      <div className="flex flex-col gap-10 lg:flex-row lg:gap-16">

        {/* Sol: Özet + Form */}
        <div className="w-full lg:w-80 shrink-0">
          {/* Puan özeti */}
          <div className="mb-6 rounded-2xl border border-[#E8E5E0] bg-white p-5 text-center">
            <p className="font-serif text-5xl font-bold text-[#1C1C1A]">{avgRating}</p>
            <div className="my-2 flex justify-center gap-1">
              {[1,2,3,4,5].map((s) => (
                <svg key={s} className={`h-4 w-4 ${s <= Math.round(Number(avgRating)) ? "text-amber-400" : "text-[#E8E5E0]"}`} fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <p className="text-[13px] text-[#9B9B98]">{reviews.length} değerlendirme</p>
          </div>

          {/* Yorum Formu */}
          <div className="rounded-2xl border border-[#E8E5E0] bg-white p-5">
            <h3 className="mb-4 font-serif text-lg font-semibold text-[#1C1C1A]">Değerlendirme Yaz</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#6B6B68]">Puanınız</label>
                <YildizSecici value={newRating} onChange={setNewRating} />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#6B6B68]">Adınız</label>
                <input
                  type="text"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="Adınız Soyadınız"
                  className="w-full rounded-lg border border-[#E8E5E0] px-3 py-2 text-[13px] text-[#1C1C1A] outline-none placeholder:text-[#9B9B98] focus:border-[#5B7B6A] transition-colors"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#6B6B68]">Yorumunuz</label>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Bu ürün hakkında ne düşünüyorsunuz?"
                  rows={4}
                  className="w-full resize-none rounded-lg border border-[#E8E5E0] px-3 py-2 text-[13px] text-[#1C1C1A] outline-none placeholder:text-[#9B9B98] focus:border-[#5B7B6A] transition-colors"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#5B7B6A] py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#4A6857] disabled:opacity-60"
              >
                {submitting ? "Gönderiliyor..." : submitted ? "✓ Yorumunuz Eklendi" : "Yorumu Gönder"}
              </button>
              {!token && (
                <p className="text-center text-[12px] text-[#9B9B98]">Yorum yapmak için <button type="button" onClick={() => setLoginModalOpen(true)} className="text-[#5B7B6A] hover:underline font-medium">giriş yapın</button>.</p>
              )}
            </form>
          </div>
        </div>

        {/* Sağ: Yorumlar listesi */}
        <div className="flex-1">
          <h2 className="mb-5 font-serif text-2xl font-semibold text-[#1C1C1A]">Müşteri Değerlendirmeleri</h2>
          <div className="space-y-4">
            <AnimatePresence>
              {reviews.map((review) => (
                <motion.div
                  key={review.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-[#E8E5E0] bg-white p-4"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5B7B6A]/10 text-[13px] font-bold text-[#5B7B6A]">
                        {review.author.charAt(0)}
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold text-[#1C1C1A]">{review.author}</p>
                        <p className="text-[11px] text-[#9B9B98]">{review.date}</p>
                      </div>
                    </div>
                    <div className="flex gap-0.5">
                      {[1,2,3,4,5].map((s) => (
                        <svg key={s} className={`h-3.5 w-3.5 ${s <= review.rating ? "text-amber-400" : "text-[#E8E5E0]"}`} fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#4A4A47]">{review.comment}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { motion, AnimatePresence } from "framer-motion";
import { CheckoutModal } from "@/components/molecules/CheckoutModal";
import { LoginModal } from "@/components/molecules/LoginModal";
import Link from "next/link";

export default function SepetSayfasi() {
  const { items, addItem, removeItem, getTotalPrice, getTotalItems } = useCartStore();
  const { token, isAuthenticated } = useAuthStore();
  const [isMounted, setIsMounted] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);

  useEffect(() => { setIsMounted(true); }, []);

  const handleCheckout = () => {
    if (isAuthenticated()) setIsCheckoutOpen(true);
    else setIsLoginOpen(true);
  };

  if (!isMounted) return null;

  const araToplam = getTotalPrice();
  const kargo = araToplam >= 500 ? 0 : 49;
  const kdv = Math.round(araToplam * 0.20);
  const toplam = araToplam + kargo + kdv - (promoApplied ? Math.round(araToplam * 0.10) : 0);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 px-4 text-center bg-[#FAFAF8] min-h-screen">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#F5F4F1]">
          <svg className="h-8 w-8 text-[#9B9B98]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </div>
        <h1 className="mb-2 font-serif text-3xl font-semibold text-[#1C1C1A]">Sepetiniz boş</h1>
        <p className="mb-8 text-[14px] text-[#6B6B68]">Sepetinize ürün ekleyerek alışverişe başlayın.</p>
        <Link href="/shop" className="rounded-xl bg-[#5B7B6A] px-8 py-3 text-[14px] font-medium text-white transition-colors hover:bg-[#4A6857]">
          Alışverişe Başla
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-12">

        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-[12px] text-[#9B9B98]">
          <Link href="/" className="hover:text-[#1C1C1A] transition-colors">Ana Sayfa</Link>
          <span>›</span>
          <span className="text-[#1C1C1A]">Alışveriş Sepeti</span>
        </nav>

        <h1 className="mb-8 font-serif text-3xl font-semibold text-[#1C1C1A]">
          Sepetiniz ({getTotalItems()} ürün)
        </h1>

        <div className="flex flex-col gap-8 lg:flex-row">

          {/* Sepet Ürünleri */}
          <div className="flex-1 space-y-3">
            <AnimatePresence mode="popLayout">
              {items.map((item) => (
                <motion.div
                  key={item._id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="flex items-center gap-4 rounded-xl border border-[#E8E5E0] bg-white p-4"
                >
                  <img src={item.imageUrl} alt={item.name} className="h-20 w-20 shrink-0 rounded-lg object-cover bg-[#F5F4F1]" />

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[14px] text-[#1C1C1A] line-clamp-1">{item.name}</p>
                    {item.selectedVariant && Object.keys(item.selectedVariant).length > 0 && (
                      <p className="mt-0.5 text-[12px] text-[#9B9B98]">
                        {Object.entries(item.selectedVariant).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                      </p>
                    )}
                    <p className="mt-0.5 text-[12px] text-[#9B9B98]">{item.brand}</p>

                    {/* Adet kontrolleri */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-[#E8E5E0] bg-white">
                        <button onClick={() => removeItem(item.cartKey || item._id, token)}
                          className="flex h-7 w-7 items-center justify-center text-[#6B6B68] hover:text-[#1C1C1A] transition-colors">
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
                        </button>
                        <span className="w-8 text-center text-[13px] font-semibold text-[#1C1C1A]">{item.quantity}</span>
                        <button onClick={() => addItem(item, token)}
                          className="flex h-7 w-7 items-center justify-center text-[#6B6B68] hover:text-[#1C1C1A] transition-colors">
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Fiyat + Sil */}
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-[15px] font-semibold text-[#1C1C1A]">
                      {(item.price * item.quantity).toLocaleString("tr-TR")} ₺
                    </span>
                    <button onClick={() => removeItem(item.cartKey || item._id, token)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9B9B98] transition-colors hover:bg-red-50 hover:text-red-500">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Sipariş Özeti */}
          <div className="w-full lg:w-80 xl:w-96">
            <div className="sticky top-20 rounded-2xl border border-[#E8E5E0] bg-white p-6">
              <h2 className="mb-5 text-[16px] font-semibold text-[#1C1C1A]">Sipariş Özeti</h2>

              <div className="space-y-3 border-b border-[#E8E5E0] pb-4">
                <div className="flex justify-between text-[14px]">
                  <span className="text-[#6B6B68]">Ara Toplam</span>
                  <span className="font-medium text-[#1C1C1A]">{araToplam.toLocaleString("tr-TR")} ₺</span>
                </div>
                <div className="flex justify-between text-[14px]">
                  <span className="text-[#6B6B68]">Kargo</span>
                  <span className={`font-medium ${kargo === 0 ? "text-[#5B7B6A]" : "text-[#1C1C1A]"}`}>
                    {kargo === 0 ? "Ücretsiz" : `${kargo} ₺`}
                  </span>
                </div>
                <div className="flex justify-between text-[14px]">
                  <span className="text-[#6B6B68]">KDV (%20)</span>
                  <span className="font-medium text-[#1C1C1A]">{kdv.toLocaleString("tr-TR")} ₺</span>
                </div>
                {promoApplied && (
                  <div className="flex justify-between text-[14px]">
                    <span className="text-[#5B7B6A]">İndirim Kodu (%10)</span>
                    <span className="font-medium text-[#5B7B6A]">-{Math.round(araToplam * 0.10).toLocaleString("tr-TR")} ₺</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between py-4">
                <span className="text-[15px] font-semibold text-[#1C1C1A]">Toplam</span>
                <span className="text-[18px] font-bold text-[#1C1C1A]">{toplam.toLocaleString("tr-TR")} ₺</span>
              </div>

              {/* İndirim Kodu */}
              <div className="mb-5 flex gap-2">
                <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="İndirim kodu"
                  className="flex-1 rounded-lg border border-[#E8E5E0] px-3 py-2 text-[13px] text-[#1C1C1A] outline-none placeholder:text-[#9B9B98] focus:border-[#5B7B6A] transition-colors" />
                <button onClick={() => promoCode.length > 0 && setPromoApplied(true)}
                  className="rounded-lg border border-[#E8E5E0] px-4 py-2 text-[13px] font-medium text-[#4A4A47] transition-colors hover:border-[#5B7B6A] hover:text-[#5B7B6A]">
                  Uygula
                </button>
              </div>

              {kargo > 0 && (
                <div className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-700">
                  🚚 {(500 - araToplam).toLocaleString("tr-TR")} ₺ daha alışveriş yapın, kargo ücretsiz olsun!
                </div>
              )}

              {/* Ödemeye Geç */}
              <button onClick={handleCheckout}
                className="w-full rounded-xl bg-[#5B7B6A] py-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#4A6857] active:scale-[0.99]">
                Ödemeye Geç
              </button>

              {/* Güven rozeti */}
              <div className="mt-4 space-y-2.5 rounded-xl bg-[#F5F4F1] p-3.5">
                {[
                  { icon: "🔒", text: "256-bit SSL ile güvenli ödeme" },
                  { icon: "🌿", text: "Bu siparişte karbon nötr kargo" },
                  { icon: "♻️", text: "Plastik içermeyen, çevre dostu paketleme" },
                ].map((b) => (
                  <div key={b.text} className="flex items-start gap-2 text-[12px] text-[#6B6B68]">
                    <span className="shrink-0">{b.icon}</span>
                    <span>{b.text}</span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-center text-[12px] text-[#9B9B98]">
                Yardıma mı ihtiyacınız var?{" "}
                <button className="text-[#5B7B6A] hover:underline font-medium">Canlı destek ile görüşün</button>
              </p>
            </div>
          </div>
        </div>
      </div>

      <CheckoutModal isOpen={isCheckoutOpen} onClose={() => setIsCheckoutOpen(false)} />
      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </div>
  );
}

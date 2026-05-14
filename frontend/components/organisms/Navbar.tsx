"use client";

import React, { useEffect, useState, useRef } from "react";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { useFavoriteStore } from "@/stores/favoriteStore";
import { useUiStore } from "@/stores/uiStore";
import { LoginModal } from "../molecules/LoginModal";
import { apiClient } from "@/lib/api";
import { Logo } from "../atoms/Logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const totalItems = useCartStore((s) => s.getTotalItems());
  const { user, token, logout } = useAuthStore();
  const favoriteCount = useFavoriteStore((s) => s.productIds.length);
  const fetchFavorites = useFavoriteStore((s) => s.fetchFavorites);
  const clearFavorites = useFavoriteStore((s) => s.clearFavorites);
  const { isLoginModalOpen, setLoginModalOpen } = useUiStore();
  const [isMounted, setIsMounted] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowResults(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setIsUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (token) { fetchFavorites(token); return; }
    clearFavorites();
  }, [token, fetchFavorites, clearFavorites]);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        try {
          const res = await apiClient.get(`/search?q=${searchQuery}`);
          setSearchResults(res.data.data);
          setShowResults(true);
        } catch { setSearchResults([]); }
        finally { setIsSearching(false); }
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  if (pathname?.startsWith("/yonetim")) return null;

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-[#E8E5E0] bg-[#FAFAF8]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-5 px-4 md:px-8">

          {/* Logo */}
          <Link href="/" className="shrink-0">
            <Logo />
          </Link>

          {/* Nav links */}
          <nav className="hidden items-center gap-5 md:flex">
            {[
              { label: "Tüm Ürünler", href: "/shop" },
              { label: "Yeni Gelenler", href: "/shop?sort=new" },
              { label: "Koleksiyonlar", href: "/shop?tab=collections" },
              { label: "Sürdürülebilirlik", href: "/shop?tab=sustainability" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[13px] font-medium text-[#4A4A47] transition-colors hover:text-[#1C1C1A]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Search */}
          <div className="relative flex-1 max-w-xs ml-auto md:max-w-sm" ref={searchRef}>
            <div className="relative">
              <svg className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9B9B98]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7 7 0 1116.65 16.65z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
                placeholder="Ürün, kategori veya marka ara..."
                className="w-full rounded-lg border border-[#E8E5E0] bg-white py-2 pl-9 pr-4 text-[13px] text-[#1C1C1A] outline-none placeholder:text-[#9B9B98] focus:border-[#5B7B6A] focus:ring-1 focus:ring-[#5B7B6A]/20 transition-all"
              />
            </div>

            <AnimatePresence>
              {showResults && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-[#E8E5E0] bg-white shadow-lg"
                >
                  {isSearching ? (
                    <div className="p-4 text-center text-sm text-[#9B9B98]">Aranıyor...</div>
                  ) : searchResults.length > 0 ? (
                    <div className="max-h-80 overflow-y-auto py-1.5">
                      {searchResults.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${p.id}`}
                          onClick={() => setShowResults(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F5F4F1] transition-colors"
                        >
                          <img src={p.imageUrl} className="h-10 w-10 rounded-lg object-cover bg-[#F5F4F1]" alt="" />
                          <div>
                            <p className="text-[13px] font-medium text-[#1C1C1A] line-clamp-1">{p.name}</p>
                            <p className="text-[11px] text-[#9B9B98]">{p.brand} · {p.category}</p>
                          </div>
                          <span className="ml-auto text-[13px] font-semibold text-[#5B7B6A]">{p.price?.toLocaleString("tr-TR")} ₺</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 text-center text-sm text-[#9B9B98]">Sonuç bulunamadı.</div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right icons */}
          <div className="flex items-center gap-0.5">

            {/* Favorites */}
            <Link
              href="/favorites"
              onClick={(e) => { if (!token) { e.preventDefault(); setLoginModalOpen(true); } }}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#4A4A47] transition-colors hover:bg-[#F5F4F1] hover:text-rose-500"
            >
              <svg className={`h-5 w-5 transition-colors ${isMounted && favoriteCount > 0 ? "fill-rose-500 text-rose-500" : "fill-none"}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12.001 20.729l-.321-.294C6.4 15.6 3 12.5 3 8.7 3 5.72 5.42 3.3 8.4 3.3c1.73 0 3.39.81 4.45 2.09A6.03 6.03 0 0117.3 3.3C20.28 3.3 22.7 5.72 22.7 8.7c0 3.8-3.4 6.9-8.68 11.74l-.319.289z" />
              </svg>
              <AnimatePresence>
                {isMounted && favoriteCount > 0 && (
                  <motion.span
                    key={favoriteCount}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ duration: 0.2, type: "spring", stiffness: 300 }}
                    className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white"
                  >
                    {favoriteCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>

            {/* Cart */}
            <Link href="/cart" className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#4A4A47] transition-colors hover:bg-[#F5F4F1] hover:text-[#1C1C1A]">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {isMounted && totalItems > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#5B7B6A] text-[9px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </Link>

            {/* User */}
            {isMounted && token ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#4A4A47] transition-colors hover:bg-[#F5F4F1] hover:text-[#1C1C1A]"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </button>
                <AnimatePresence>
                  {isUserMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-[#E8E5E0] bg-white shadow-xl overflow-hidden"
                    >
                      <div className="border-b border-[#E8E5E0] px-4 py-3">
                        <p className="text-sm font-semibold text-[#1C1C1A]">{user?.name}</p>
                        <p className="text-xs text-[#9B9B98] mt-0.5">{user?.email}</p>
                      </div>
                      <nav className="py-1">
                        {[
                          { href: "/account/orders", icon: "📦", label: "Siparişlerim" },
                          { href: "/favorites", icon: "♡", label: "Favorilerim", count: favoriteCount },
                          { href: "/account/info", icon: "👤", label: "Profilim" },
                          { href: "/account/reviews", icon: "⭐", label: "Değerlendirmelerim" },
                        ].map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center justify-between px-4 py-2.5 text-sm text-[#4A4A47] hover:bg-[#F5F4F1] transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <span>{item.icon}</span>
                              {item.label}
                            </span>
                            {item.count && item.count > 0 && (
                              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-500">{item.count}</span>
                            )}
                          </Link>
                        ))}
                      </nav>
                      <div className="border-t border-[#E8E5E0] py-1">
                        <button
                          onClick={() => { logout(); clearFavorites(); setIsUserMenuOpen(false); }}
                          className="w-full px-4 py-2.5 text-left text-sm text-red-500 hover:bg-red-50 transition-colors"
                        >
                          Çıkış Yap
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                onClick={() => setLoginModalOpen(true)}
                className="ml-1 rounded-lg border border-[#E8E5E0] bg-white px-3 py-1.5 text-[13px] font-medium text-[#4A4A47] transition-colors hover:border-[#1C1C1A] hover:text-[#1C1C1A]"
              >
                Giriş Yap
              </button>
            )}
          </div>
        </div>
      </header>

      <LoginModal isOpen={isLoginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </>
  );
};

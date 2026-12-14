'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingCart, Heart, Search, Menu, X, Store, User, ChevronDown } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useMenu } from '@/context/MenuContext';
import { useTheme } from '@/components/shared/ThemeProvider';

export default function Header() {
  const { cart, openCart } = useCart();
  const { headerMenu, mobileMenu, openMobile, closeMobile, isMobileOpen } = useMenu();
  const { theme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [expandedMobileIds, setExpandedMobileIds] = useState<Record<string, boolean>>({});

  const toggleMobileSubmenu = (id: string) => {
    setExpandedMobileIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = headerMenu?.items || [];
  const mobileNavItems = mobileMenu?.items && mobileMenu.items.length > 0 ? mobileMenu.items : navItems;

  return (
    <>
      <header
        className="sticky top-0 z-40 transition-shadow duration-200"
        style={{
          backgroundColor: 'var(--sf-bg)',
          borderBottom: '1px solid var(--sf-border)',
          boxShadow: scrolled ? 'var(--sf-shadow)' : 'none',
          height: 'var(--sf-nav-height)',
        }}
      >
        <div className="sf-container h-full flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            {theme.logo ? (
              <img src={theme.logo} alt={theme.storeName} className="max-h-8 max-w-[140px] w-auto object-contain" />
            ) : (
              <div className="flex items-center gap-2">
                <Store size={22} style={{ color: 'var(--sf-primary)' }} />
                <span className="text-lg font-bold tracking-tight" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
                  {theme.storeName || 'Store'}
                </span>
              </div>
            )}
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            {navItems.map(item => {
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const isOpen = openDropdownId === item.id;
              if (!hasChildren) {
                return (
                  <Link key={item.id} href={item.url || '#'} target={item.target}
                    className="text-sm font-medium transition-colors hover:opacity-70"
                    style={{ color: 'var(--sf-text)' }}>
                    {item.label}
                  </Link>
                );
              }
              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => setOpenDropdownId(item.id)}
                  onMouseLeave={() => setOpenDropdownId(null)}
                >
                  <div className="flex items-center gap-1">
                    <Link
                      href={item.url || '#'}
                      target={item.target}
                      className="text-sm font-medium transition-colors hover:opacity-70 py-2"
                      style={{ color: 'var(--sf-text)' }}
                    >
                      {item.label}
                    </Link>
                    <button
                      type="button"
                      aria-label={`Toggle ${item.label} submenu`}
                      aria-expanded={isOpen}
                      onClick={() => setOpenDropdownId(isOpen ? null : item.id)}
                      className="p-0.5 rounded hover:opacity-70 transition-transform"
                      style={{ color: 'var(--sf-text)' }}
                    >
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                  {isOpen && (
                    <div
                      className="absolute left-0 top-full pt-1 z-50 min-w-[220px]"
                    >
                      <div
                        className="rounded-xl py-2 shadow-xl border"
                        style={{
                          backgroundColor: 'var(--sf-bg)',
                          borderColor: 'var(--sf-border)',
                          boxShadow: 'var(--sf-shadow)',
                        }}
                      >
                        {item.children!.map((child) => (
                          <div key={child.id}>
                            <Link
                              href={child.url || '#'}
                              target={child.target}
                              onClick={() => setOpenDropdownId(null)}
                              className="block px-4 py-2 text-sm font-medium hover:opacity-75 transition-opacity"
                              style={{ color: 'var(--sf-text)' }}
                            >
                              {child.label}
                            </Link>
                            {child.children && child.children.length > 0 && (
                              <div className="pl-4 pb-1 space-y-0.5">
                                {child.children.map((grandChild) => (
                                  <Link
                                    key={grandChild.id}
                                    href={grandChild.url || '#'}
                                    target={grandChild.target}
                                    onClick={() => setOpenDropdownId(null)}
                                    className="block px-4 py-1.5 text-xs hover:opacity-75 transition-opacity"
                                    style={{ color: 'var(--sf-text-muted)' }}
                                  >
                                    {grandChild.label}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {navItems.length === 0 && (
              <>
                <Link href="/products" className="text-sm font-medium" style={{ color: 'var(--sf-text)' }}>Products</Link>
                <Link href="/categories" className="text-sm font-medium" style={{ color: 'var(--sf-text)' }}>Categories</Link>
                <Link href="/blog" className="text-sm font-medium" style={{ color: 'var(--sf-text)' }}>Blog</Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button onClick={() => setSearchOpen(true)} className="p-2 rounded-lg hover:opacity-70 transition-opacity" style={{ color: 'var(--sf-text)' }}>
              <Search size={18} />
            </button>
            <Link href="/wishlist" className="p-2 rounded-lg hover:opacity-70 transition-opacity hidden sm:flex" style={{ color: 'var(--sf-text)' }} title="Wishlist">
              <Heart size={18} />
            </Link>
            <Link href="/account" className="p-2 rounded-lg hover:opacity-70 transition-opacity hidden sm:flex" style={{ color: 'var(--sf-text)' }} title="My Account">
              <User size={18} />
            </Link>
            <button onClick={openCart} className="relative p-2 rounded-lg hover:opacity-70 transition-opacity" style={{ color: 'var(--sf-text)' }}>
              <ShoppingCart size={18} />
              {cart.itemCount > 0 && (
                <span className="absolute -top-1 -right-1 text-xs font-bold text-white w-4 h-4 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: 'var(--sf-primary)', fontSize: '10px' }}>
                  {cart.itemCount > 9 ? '9+' : cart.itemCount}
                </span>
              )}
            </button>
            <button onClick={isMobileOpen ? closeMobile : openMobile} className="lg:hidden p-2 rounded-lg" style={{ color: 'var(--sf-text)' }}>
              {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-30 pt-16" style={{ backgroundColor: 'var(--sf-overlay)' }} onClick={closeMobile}>
          <div className="absolute top-16 left-0 right-0 shadow-lg p-4 flex flex-col gap-2"
            style={{ backgroundColor: 'var(--sf-bg)', borderBottom: '1px solid var(--sf-border)' }}
            onClick={e => e.stopPropagation()}>
            {(mobileNavItems.length > 0 ? mobileNavItems : [
              { id: 'p', label: 'Products', url: '/products', target: '_self' as const, children: [] },
              { id: 'c', label: 'Categories', url: '/categories', target: '_self' as const, children: [] },
              { id: 'b', label: 'Blog', url: '/blog', target: '_self' as const, children: [] },
            ]).concat([
              { id: 'acc', label: 'My Account', url: '/account', target: '_self' as const, children: [] }
            ]).map(item => {
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const isExpanded = Boolean(expandedMobileIds[item.id]);
              return (
                <div key={item.id} className="border-b last:border-0" style={{ borderColor: 'var(--sf-border)' }}>
                  <div className="flex items-center justify-between">
                    <Link href={item.url || '#'} target={item.target} onClick={closeMobile}
                      className="flex-1 py-3 px-2 text-base font-medium"
                      style={{ color: 'var(--sf-text)' }}>
                      {item.label}
                    </Link>
                    {hasChildren && (
                      <button
                        type="button"
                        aria-label={`Expand ${item.label}`}
                        onClick={() => toggleMobileSubmenu(item.id)}
                        className="p-2"
                        style={{ color: 'var(--sf-text-muted)' }}
                      >
                        <ChevronDown
                          size={16}
                          className={`transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                    )}
                  </div>
                  {hasChildren && isExpanded && (
                    <div className="pl-4 pb-2 space-y-1">
                      {item.children!.map((child) => (
                        <div key={child.id}>
                          <Link
                            href={child.url || '#'}
                            target={child.target}
                            onClick={closeMobile}
                            className="block py-2 px-2 text-sm font-medium"
                            style={{ color: 'var(--sf-text-muted)' }}
                          >
                            {child.label}
                          </Link>
                          {child.children && child.children.length > 0 && (
                            <div className="pl-3 space-y-1">
                              {child.children.map((grandChild) => (
                                <Link
                                  key={grandChild.id}
                                  href={grandChild.url || '#'}
                                  target={grandChild.target}
                                  onClick={closeMobile}
                                  className="block py-1.5 px-2 text-xs"
                                  style={{ color: 'var(--sf-text-muted)' }}
                                >
                                  {grandChild.label}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4" style={{ backgroundColor: 'var(--sf-overlay)' }} onClick={() => setSearchOpen(false)}>
          <div className="w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden" style={{ backgroundColor: 'var(--sf-bg)' }} onClick={e => e.stopPropagation()}>
            <form onSubmit={(e) => { e.preventDefault(); window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`; }}>
              <div className="flex items-center gap-3 p-4">
                <Search size={18} style={{ color: 'var(--sf-text-muted)' }} />
                <input autoFocus type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search products…" className="flex-1 outline-none bg-transparent text-base"
                  style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-body-font)' }} />
                <button type="button" onClick={() => setSearchOpen(false)}>
                  <X size={18} style={{ color: 'var(--sf-text-muted)' }} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

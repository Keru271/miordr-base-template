'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { healProductImageUrl, DEFAULT_PRODUCT_FALLBACK } from '@/components/ui/SafeImage';
import {
  Sparkles,
  Bot,
  Send,
  X,
  Minimize2,
  Maximize2,
  RotateCcw,
  ShoppingBag,
  ExternalLink,
  ChevronRight,
  Eye,
  EyeOff,
  Check,
  Package,
} from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';
import { useCart } from '@/hooks/useCart';

interface StorefrontAiProps {
  theme?: ThemeConfig;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  products?: Array<{
    id: string;
    name: string;
    price: number;
    compareAtPrice?: number | null;
    image: string;
    slug: string;
    category?: string;
    inStock?: boolean;
  }>;
  suggestedPrompts?: string[];
  model?: string;
  timestamp: string;
}

export function StorefrontAiAssistant({ theme }: StorefrontAiProps) {
  // Master toggle from Theme / Store CMS settings
  const isMasterEnabled = theme?.storefrontAiEnabled !== false;

  const [isOpen, setIsOpen] = useState(false);
  const [isHiddenByCustomer, setIsHiddenByCustomer] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});

  const cart = useCart();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const storeName = theme?.storeName || 'Store';
  const currency = theme?.currency || 'USD';
  const sym =
    new Intl.NumberFormat('en-US', { style: 'currency', currency })
      .formatToParts(0)
      .find((p) => p.type === 'currency')?.value || currency;

  const defaultGreeting: ChatMessage = {
    id: 'welcome',
    sender: 'assistant',
    text: `👋 **Welcome to ${storeName}!**\n\nI'm your **AI Shopping Assistant**, powered by Gemini. Ask me about our latest drops, product recommendations, sizing, or store shipping policies.`,
    suggestedPrompts: [
      '🔥 Show top bestsellers',
      `✨ Curated items under ${sym}2,500`,
      '👟 Tell me about new arrivals',
      '🚚 Shipping & returns policy',
    ],
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };

  const [messages, setMessages] = useState<ChatMessage[]>([defaultGreeting]);

  // Load customer preference from localStorage
  useEffect(() => {
    try {
      const savedHidden = localStorage.getItem('storefront_ai_hidden');
      if (savedHidden === 'true') {
        setIsHiddenByCustomer(true);
      }
    } catch {}
  }, []);

  const toggleCustomerHide = (hide: boolean) => {
    setIsHiddenByCustomer(hide);
    if (hide) setIsOpen(false);
    try {
      localStorage.setItem('storefront_ai_hidden', hide ? 'true' : 'false');
    } catch {}
  };

  // Scroll to bottom when messages update
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, isMinimized]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = (queryText || inputMessage).trim();
    if (!textToSend || isLoading) return;

    setInputMessage('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
      const historyPayload = messages.slice(-8).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        content: m.text,
      }));

      const res = await fetch(`${apiUrl}/ai-shopping-assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: textToSend,
          currency,
          history: historyPayload,
          limit: 3,
        }),
      });

      if (!res.ok) throw new Error('AI response failed');

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: data.text || data.reply || `Here are some recommendations from ${storeName}:`,
        products: data.products || [],
        suggestedPrompts: data.suggestedPrompts || [],
        model: data.model,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.warn('[StorefrontAiAssistant] Request error:', err);
      const fallbackMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: `I'm having a brief connection hitch reaching the AI catalog, but you can explore our complete collections anytime!`,
        suggestedPrompts: ['Show best sellers', 'Browse all products'],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToCart = (product: any) => {
    try {
      cart.add({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        quantity: 1,
        image: product.image,
      });

      setAddedItemIds((prev) => ({ ...prev, [product.id]: true }));
      setTimeout(() => {
        setAddedItemIds((prev) => ({ ...prev, [product.id]: false }));
      }, 2500);
    } catch (err) {
      console.error('Failed to add product to cart:', err);
    }
  };

  const handleResetChat = () => {
    setMessages([defaultGreeting]);
  };

  // If master disabled in CMS, render nothing at all
  if (!isMasterEnabled) {
    return null;
  }

  // If shopper minimized/hid the Storefront AI, show minimal "Show AI" pill
  if (isHiddenByCustomer) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          onClick={() => toggleCustomerHide(false)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-lg backdrop-blur hover:bg-slate-900 transition-all cursor-pointer border border-white/20"
          title="Show Storefront AI Assistant"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>Show AI Assistant</span>
          <Eye className="w-3 h-3 text-slate-300 ml-1" />
        </button>
      </div>
    );
  }

  return (
    <>
      {/* ── 1. Floating Launcher Button (When Chat is Closed) ──────────────── */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 group animate-in fade-in slide-in-from-bottom-3 duration-300">
          {/* Quick Option to Hide the AI */}
          <button
            onClick={() => toggleCustomerHide(true)}
            className="p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-500 hover:text-slate-800 shadow-md border border-slate-200 transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
            title="Hide Storefront AI"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>

          {/* Main Launcher Pill */}
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-slate-950 text-white shadow-2xl hover:bg-slate-900 transition-all hover:scale-105 cursor-pointer border border-white/15"
          >
            <div className="w-6 h-6 rounded-full bg-linear-to-tr from-amber-400 to-emerald-400 text-slate-950 flex items-center justify-center font-bold">
              <Sparkles className="w-3.5 h-3.5 fill-current" />
            </div>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-xs font-bold flex items-center gap-1">
                Storefront AI
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </span>
              <span className="text-[10px] text-slate-300 font-normal">Ask Shopping Assistant</span>
            </div>
          </button>
        </div>
      )}

      {/* ── 2. Interactive Storefront AI Chat Window ───────────────────────── */}
      {isOpen && (
        <div
          className={`fixed bottom-5 right-5 z-50 bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden font-sans text-slate-900 transition-all duration-200 ${
            isMinimized
              ? 'w-80 h-14'
              : 'w-[92vw] sm:w-[410px] h-[580px] max-h-[85vh]'
          }`}
        >
          {/* ── Header ── */}
          <div className="p-3.5 px-4 bg-slate-950 text-white flex items-center justify-between shrink-0 select-none">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-linear-to-tr from-amber-400 to-emerald-400 text-slate-950 flex items-center justify-center font-bold shrink-0">
                <Sparkles className="w-4 h-4 fill-current" />
              </div>
              <div className="flex flex-col min-w-0">
                <h3 className="text-xs font-bold tracking-tight truncate flex items-center gap-1.5">
                  <span>{storeName} AI</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/15 text-amber-300 font-normal">
                    Gemini
                  </span>
                </h3>
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online · Ready to help
                </span>
              </div>
            </div>

            {/* Header Action Icons */}
            <div className="flex items-center gap-1 text-slate-300">
              <button
                onClick={handleResetChat}
                className="p-1 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Restart conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => toggleCustomerHide(true)}
                className="p-1 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Hide Storefront AI"
              >
                <EyeOff className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ── Content Body (Hidden when minimized) ── */}
          {!isMinimized && (
            <>
              {/* Message Scroll Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50 text-xs">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl p-3 leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-slate-900 text-white rounded-br-xs shadow-xs'
                          : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs shadow-2xs'
                      }`}
                    >
                      <div className="whitespace-pre-wrap font-normal">
                        {msg.text.split('\n').map((line, i) => (
                          <React.Fragment key={i}>
                            {line.startsWith('**') && line.endsWith('**') ? (
                              <strong className="font-bold">{line.replace(/\*\*/g, '')}</strong>
                            ) : line.startsWith('###') ? (
                              <h4 className="font-bold text-sm mt-1 mb-0.5 text-slate-950">{line.replace(/^###\s*/, '')}</h4>
                            ) : (
                              line
                            )}
                            {i < msg.text.split('\n').length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </div>

                      {/* Product Recommendation Cards Carousel */}
                      {msg.products && msg.products.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Recommended for you
                          </span>
                          <div className="grid grid-cols-1 gap-2">
                            {msg.products.map((prod) => (
                              <div
                                key={prod.id}
                                className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all group"
                              >
                                <img
                                  src={healProductImageUrl(prod.image)}
                                  alt={prod.name}
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                                  }}
                                  className="w-12 h-12 rounded-lg object-cover bg-white shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <Link
                                    href={`/products/${prod.slug}`}
                                    className="font-bold text-xs text-slate-900 truncate block hover:underline"
                                  >
                                    {prod.name}
                                  </Link>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="font-bold text-xs text-slate-900">
                                      {sym}{Number(prod.price).toLocaleString()}
                                    </span>
                                    {prod.compareAtPrice && prod.compareAtPrice > prod.price && (
                                      <span className="text-[10px] text-slate-400 line-through">
                                        {sym}{Number(prod.compareAtPrice).toLocaleString()}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => handleAddToCart(prod)}
                                    className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                      addedItemIds[prod.id]
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs'
                                    }`}
                                    title="Add to Bag"
                                  >
                                    {addedItemIds[prod.id] ? (
                                      <Check className="w-3.5 h-3.5" />
                                    ) : (
                                      <ShoppingBag className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <Link
                                    href={`/products/${prod.slug}`}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-200 transition-colors"
                                    title="View Product Details"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </Link>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <span className="text-[9px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
                  </div>
                ))}

                {/* Loading indicator */}
                {isLoading && (
                  <div className="flex items-center gap-2 p-3 max-w-[70%] bg-white rounded-2xl rounded-bl-xs border border-slate-200 shadow-2xs">
                    <div className="w-2 h-2 rounded-full bg-slate-900 animate-bounce" />
                    <div className="w-2 h-2 rounded-full bg-slate-900 animate-bounce [animation-delay:0.2s]" />
                    <div className="w-2 h-2 rounded-full bg-slate-900 animate-bounce [animation-delay:0.4s]" />
                    <span className="text-[11px] text-slate-500 font-medium ml-1">
                      Gemini is finding recommendations...
                    </span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Prompt Suggestion Chips */}
              {messages.length > 0 && messages[messages.length - 1].suggestedPrompts && (
                <div className="p-2 px-3 border-t border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  {messages[messages.length - 1].suggestedPrompts!.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      disabled={isLoading}
                      className="px-2.5 py-1 rounded-full text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium whitespace-nowrap transition-colors border border-slate-200 cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Control Box */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={`Ask ${storeName} AI for styles, sizes, or gifts...`}
                  disabled={isLoading}
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white transition-all"
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputMessage.trim()}
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white transition-all disabled:opacity-40 cursor-pointer shadow-xs shrink-0"
                  title="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}

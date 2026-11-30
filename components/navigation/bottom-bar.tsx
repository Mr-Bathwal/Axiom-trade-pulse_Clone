// FILE: components/navigation/bottom-bar.tsx - THE THIN STATUS BAR FIXED TO THE BOTTOM OF THE
// SCREEN (presets, quick links, price, connection status, social icons)
// KEYWORDS: `fixed bottom-0 left-0 right-0` (pinned to the viewport), flex with three groups (left
// / centre / right), inline SVG icons.
// HONEST NOTES: this bar is a VISUAL CLONE. The '$166.25' value and 'Connection is stable' are
// hard-coded text (not wired to the Redux price or to the Pusher connection state); the buttons
// have no handlers.
// 'use client'.
'use client';

// One icon from Lucide; the rest are inline SVG paths.
import { ChevronDown } from 'lucide-react';

// BottomBar: no props.
export function BottomBar() {
  // RENDER: a 32px-high fixed strip; three groups spread with justify-between.
  return (
    <div className="fixed bottom-0 left-0 right-0 h-8 bg-[#0a0a0f] border-t border-white/[0.06] flex items-center justify-between px-3 z-50">
      {/* Left Section */}
      {/* LEFT: preset button, wallet selector ('1 = 0'), settings and folder icons. */}
      <div className="flex items-center gap-2">
        {/* Preset Button */}
        <button className="px-1.5 py-0.5 bg-[#5b8def]/20 text-[#5b8def] text-[10px] font-semibold rounded hover:bg-[#5b8def]/30">
          PRESET 1
        </button>

        {/* Wallet Selector */}
        <div className="flex items-center gap-1 text-[10px]">
          <svg className="w-3 h-3 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="text-white/70">1</span>
          <span className="text-white/50">=</span>
          <span className="text-white/70">0</span>
          <button className="hover:bg-white/5 rounded p-0.5">
            <ChevronDown className="w-2.5 h-2.5 text-white/50" />
          </button>
        </div>

        {/* Settings Icon */}
        <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Settings">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>

        {/* Folder Icon */}
        <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Folder">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
        </button>
      </div>

      {/* Center Section - Quick Links */}
      {/* CENTRE: Wallet / Twitter / Discover / Pulse / PnL quick links, a users icon and a */}
      {/* green dollar figure. */}
      <div className="flex items-center gap-3">
        <button className="flex items-center gap-1 text-[10px] text-white/60 hover:text-white">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
          Wallet
        </button>

        <button className="flex items-center gap-1 text-[10px] text-white/60 hover:text-white">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
            <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
          </svg>
          Twitter
        </button>

        <button className="flex items-center gap-1 text-[10px] text-white/60 hover:text-white">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Discover
        </button>

        <button className="flex items-center gap-1 text-[10px] text-white/60 hover:text-white">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Pulse
        </button>

        <button className="flex items-center gap-1 text-[10px] text-white/60 hover:text-white">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          PnL
        </button>

        {/* Additional Icons */}
        <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Users">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </button>

        {/* Dollar Value */}
        {/* Static value (hard-coded). */}
        <div className="text-emerald-500 text-[10px] font-semibold">$166.25</div>
      </div>

      {/* Right Section */}
      {/* RIGHT: connection indicator, GLOBAL dropdown look-alike and a row of icon buttons */}
      {/* (mail, notifications, help, Discord, X, docs). */}
      <div className="flex items-center gap-2">
        {/* Connection Status */}
        {/* Connection status: a green dot + text - STATIC (does not read the real Pusher */}
        {/* state). */}
        <div className="flex items-center gap-1 text-[10px]">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
          <span className="text-white/60">Connection is stable</span>
        </div>

        {/* Global Dropdown */}
        <button className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] text-white/70 hover:bg-white/5 rounded font-medium">
          GLOBAL
          <ChevronDown className="w-2.5 h-2.5 text-white/50" />
        </button>

        {/* Icon Group */}
        <div className="flex items-center gap-1.5">
          <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Mail">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </button>

          <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Notifications">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>

          <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Help">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

          {/* Discord */}
          <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Discord">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
          </button>

          {/* Twitter/X */}
          <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Twitter">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </button>

          {/* Docs */}
          <button className="p-0.5 hover:bg-white/5 rounded text-white/50" title="Docs">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

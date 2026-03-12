import React from "react";

import {
  PenBox, LayoutDashboard, FileText, GraduationCap,
  ChevronDown, StarsIcon, Video, BarChart2, FileSearch,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Image from "next/image";
import { checkUser } from "@/lib/checkUser";

export default async function Header() {
  await checkUser();

  return (
    <>
      {/* ── Thin top accent line ───────────────────────────────────────────── */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[60] bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-70" />

      <header className="fixed top-[2px] w-full z-50 border-b border-white/[0.06] bg-zinc-950/75 backdrop-blur-xl">
        {/* subtle inner glow */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none" />

        <nav className="relative container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">

          {/* ── Logo ──────────────────────────────────────────────────────── */}
          <Link href="/" className="group flex items-center gap-3 shrink-0">
            <div className="relative">
              <div className="absolute -inset-1 rounded-xl bg-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm" />
              <Image
                src="/logo.png"
                alt="Sensai Logo"
                width={200}
                height={60}
                className="relative h-9 w-auto object-contain"
              />
            </div>
          </Link>

          {/* ── Right side ────────────────────────────────────────────────── */}
          <div className="flex items-center gap-1.5 md:gap-2">
            <SignedIn>

              {/* Industry Insights */}
              <Link href="/dashboard" className="group">
                <span className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-all duration-200">
                  <LayoutDashboard className="h-4 w-4 group-hover:text-cyan-400 transition-colors" />
                  Industry Insights
                </span>
                <span className="md:hidden flex items-center justify-center w-9 h-9 rounded-xl text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-all">
                  <LayoutDashboard className="h-4 w-4" />
                </span>
              </Link>

              {/* ── Growth Tools Dropdown ──────────────────────────────────── */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="group flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-zinc-950 transition-all duration-200 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-400/30 hover:scale-[1.02] active:scale-[0.98]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span className="hidden md:block tracking-wide">Growth Tools</span>
                    <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="w-60 bg-zinc-900/95 backdrop-blur-xl border border-white/[0.08] shadow-2xl shadow-black/70 rounded-2xl p-2 animate-in fade-in-0 zoom-in-95 duration-150"
                >
                  {/* Section label */}
                  <p className="px-3 pt-1 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-600">
                    Career Tools
                  </p>

                  <NavItem href="/resume" icon={FileText} label="Build Resume" />

                  <NavItem href="/resume-analyzer" icon={FileSearch} label="Resume Analyzer" badge="AI" />
                  <NavItem href="/ai-cover-letter" icon={PenBox} label="Cover Letter" />

                  {/* Divider */}
                  <div className="my-2 mx-2 border-t border-white/[0.06]" />

                  <p className="px-3 pt-1 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-600">
                    Interview Prep
                  </p>

                  <NavItem href="/interview" icon={GraduationCap} label="Quiz Section" />

                  {/* Mock Interview — highlighted */}
                  <DropdownMenuItem asChild>
                    <Link
                      href="/mock-interview"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 cursor-pointer group
                        bg-cyan-500/8 hover:bg-cyan-500/15 transition-all duration-150 outline-none"
                    >
                      <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-500/15 group-hover:bg-cyan-500/25 transition-colors">
                        <Video className="h-3.5 w-3.5 text-cyan-400" />
                      </span>
                      <span className="flex-1 text-sm font-semibold text-cyan-300 group-hover:text-cyan-200">
                        Mock Interview
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 tracking-wide">
                        LIVE
                      </span>
                    </Link>
                  </DropdownMenuItem>

                  <NavItem href="/mock-interview/history" icon={BarChart2} label="Interview History" />

                  {/* Bottom padding */}
                  <div className="h-1" />
                </DropdownMenuContent>
              </DropdownMenu>

            </SignedIn>

            <SignedOut>
              <SignInButton>
                <button className="px-4 py-2 rounded-xl text-sm font-medium border border-white/10 text-zinc-300 hover:text-zinc-100 hover:bg-white/[0.06] hover:border-white/20 transition-all duration-200">
                  Sign In
                </button>
              </SignInButton>
            </SignedOut>

            <SignedIn>
              {/* Thin divider */}
              <div className="hidden md:block w-px h-6 bg-white/10 mx-1" />

              <UserButton
                appearance={{
                  elements: {
                    avatarBox:
                      "w-8 h-8 ring-2 ring-white/10 hover:ring-cyan-500/60 transition-all duration-300 rounded-full",
                    userButtonPopoverCard:
                      "shadow-2xl shadow-black/80 bg-zinc-900 border border-white/10 rounded-2xl",
                    userPreviewMainIdentifier: "font-semibold text-zinc-100 text-sm",
                    userPreviewSecondaryIdentifier: "text-zinc-500 text-xs",
                    userButtonPopoverActionButton:
                      "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] rounded-xl transition-all",
                  },
                }}
                afterSignOutUrl="/"
              />
            </SignedIn>
          </div>
        </nav>
      </header>
    </>
  );
}

// ── Reusable nav item ─────────────────────────────────────────────────────────
function NavItem({ href, icon: Icon, label, badge }) {
  return (
    <DropdownMenuItem asChild>
      <Link
        href={href}
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 cursor-pointer group
          text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-all duration-150 outline-none"
      >
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/[0.04] group-hover:bg-white/[0.08] transition-colors">
          <Icon className="h-3.5 w-3.5 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
        </span>
        <span className="flex-1 text-sm font-medium">{label}</span>
        {badge && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 tracking-wide">
            {badge}
          </span>
        )}
      </Link>
    </DropdownMenuItem>
  );
}
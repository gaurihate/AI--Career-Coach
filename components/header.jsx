import React from "react";
import { Button } from "./ui/button";
import {
  PenBox,
  LayoutDashboard,
  FileText,
  GraduationCap,
  ChevronDown,
  StarsIcon,
  Video,
  BarChart2,
} from "lucide-react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Image from "next/image";
import { checkUser } from "@/lib/checkUser";

export default async function Header() {
  await checkUser();

  return (
    <header className="fixed top-0 w-full z-50 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-md supports-[backdrop-filter]:bg-zinc-950/60">
      <nav className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/">
          <Image
            src={"/logo.png"}
            alt="Sensai Logo"
            width={200}
            height={60}
            className="h-12 py-1 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center space-x-2 md:space-x-3">
          <SignedIn>
            {/* Industry Insights */}
            <Link href="/dashboard">
              <Button
                variant="ghost"
                className="hidden md:inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
              >
                <LayoutDashboard className="h-4 w-4" />
                Industry Insights
              </Button>
              <Button variant="ghost" className="md:hidden w-10 h-10 p-0 text-zinc-400 hover:text-zinc-100">
                <LayoutDashboard className="h-4 w-4" />
              </Button>
            </Link>

            {/* Growth Tools Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold transition-colors">
                  <StarsIcon className="h-4 w-4" />
                  <span className="hidden md:block">Growth Tools</span>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-56 bg-zinc-900 border border-zinc-800 shadow-2xl shadow-black/60 rounded-xl p-1"
              >
                <DropdownMenuItem asChild>
                  <Link
                    href="/resume"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                  >
                    <FileText className="h-4 w-4 text-zinc-500" />
                    Build Resume
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link
                    href="/ai-cover-letter"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                  >
                    <PenBox className="h-4 w-4 text-zinc-500" />
                    Cover Letter
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link
                    href="/interview"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                  >
                    <GraduationCap className="h-4 w-4 text-zinc-500" />
                    Quiz Section
                  </Link>
                </DropdownMenuItem>

                {/* Divider */}
                <div className="my-1 border-t border-zinc-800" />

                {/* Mock Interview */}
                <DropdownMenuItem asChild>
                  <Link
                    href="/mock-interview"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 cursor-pointer"
                  >
                    <Video className="h-4 w-4" />
                    <span className="flex-1 font-medium">Mock Interview</span>
                    <span className="text-[10px] font-bold bg-cyan-500 text-zinc-950 rounded-full px-1.5 py-0.5 leading-none tracking-wide">
                      NEW
                    </span>
                  </Link>
                </DropdownMenuItem>

                {/* Interview History */}
                <DropdownMenuItem asChild>
                  <Link
                    href="/mock-interview/history"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                  >
                    <BarChart2 className="h-4 w-4 text-zinc-500" />
                    Interview History
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SignedIn>

          <SignedOut>
            <SignInButton>
              <Button
                variant="outline"
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
              >
                Sign In
              </Button>
            </SignInButton>
          </SignedOut>

          <SignedIn>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-9 h-9 ring-2 ring-zinc-700 hover:ring-cyan-500 transition-all",
                  userButtonPopoverCard: "shadow-2xl shadow-black/80 bg-zinc-900 border border-zinc-800",
                  userPreviewMainIdentifier: "font-semibold text-zinc-100",
                },
              }}
              afterSignOutUrl="/"
            />
          </SignedIn>
        </div>
      </nav>
    </header>
  );
}
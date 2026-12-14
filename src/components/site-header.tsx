import Image from "next/image";
import Link from "next/link";

import { HeaderAuth } from "@/src/components/header-auth";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e4eef3] bg-[#f7fffe] shadow-[0_8px_20px_rgba(16,50,70,0.06)]">
      <div className="grid h-[68px] w-full grid-cols-[auto_1fr_auto] items-center px-6 sm:px-8">
        <Link href="/" className="justify-self-start" aria-label="E-Learning Guru home">
          <Image
            src="/logo.png"
            alt="E-Learning Guru, powered by Consent Guru"
            width={1024}
            height={341}
            priority
            className="h-14 w-auto"
            style={{ width: "auto" }}
          />
        </Link>
        <nav className="hidden items-center justify-center gap-8 text-[15px] font-semibold text-[#1c3b55] md:flex">
          <Link href="/" className="border-b-2 border-transparent pb-1 transition-colors duration-200 hover:border-[#12b5a5] hover:text-[#0e9b8d]">
            Home
          </Link>
          <Link href="/#courses" className="border-b-2 border-transparent pb-1 transition-colors duration-200 hover:border-[#12b5a5] hover:text-[#0e9b8d]">
            Courses
          </Link>
          <Link href="/#about" className="border-b-2 border-transparent pb-1 transition-colors duration-200 hover:border-[#12b5a5] hover:text-[#0e9b8d]">
            About
          </Link>
          <Link href="/#resources" className="border-b-2 border-transparent pb-1 transition-colors duration-200 hover:border-[#12b5a5] hover:text-[#0e9b8d]">
            Resources
          </Link>
          <a
            href="https://consentguru.com"
            target="_blank"
            rel="noopener noreferrer"
            className="border-b-2 border-transparent pb-1 transition-colors duration-200 hover:border-[#12b5a5] hover:text-[#0e9b8d]"
          >
            Consent Guru
          </a>
        </nav>
        <div className="justify-self-end">
          <HeaderAuth />
        </div>
      </div>
    </header>
  );
}

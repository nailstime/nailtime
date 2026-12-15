// Original header and hero wordmarks from the main site.
export function HeaderBrand() {
  return (
    <span className="flex shrink-0 flex-col gap-0.5 whitespace-nowrap font-sans leading-none">
      <span className="font-serif text-xl font-semibold tracking-tight text-site-dark">
        Nail Time <span className="font-light text-[#975665]">&amp; Spa</span>
      </span>
      <span lang="ja" className="text-[10px] font-light tracking-[0.22em] text-[#925463]">ネイルタイム</span>
    </span>
  )
}

export function StudioBrand() {
  return (
    <div className="flex flex-col items-center gap-2 font-sans">
      <span className="whitespace-nowrap text-sm font-medium uppercase tracking-[0.28em] text-site-dark/85 sm:text-lg sm:tracking-[0.44em] md:text-xl lg:text-2xl">
        Nail Time <span className="text-[#975665]">&amp; Spa</span>
      </span>
      <span lang="ja" className="text-[11px] tracking-[0.28em] text-[#925463]">ネイルタイム</span>
      <div className="flex items-center justify-center gap-3">
        <span className="block h-px w-6 shrink-0 bg-sand/55" />
        <span className="text-[9px] tracking-[0.3em] text-site-gray">ดอนหัวฬอ · ชลบุรี</span>
      </div>
    </div>
  )
}

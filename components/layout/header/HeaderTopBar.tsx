import { ShieldCheckIcon, ZapIcon } from './HeaderIcons';
import { HEADER_TOP_BAR } from './header-config';

export function HeaderTopBar() {
  return (
    <div className="bg-header-topbar text-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 text-slate-200">
          <ShieldCheckIcon className="h-4 w-4 shrink-0 text-[#38bdf8]" />
          <p className="truncate">
            <span>{HEADER_TOP_BAR.trustText} </span>
            <strong className="font-semibold text-white">
              {HEADER_TOP_BAR.hotline}
            </strong>
          </p>
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 font-medium text-[#38bdf8] md:flex">
          <ZapIcon className="h-3.5 w-3.5 shrink-0" />
          <span>{HEADER_TOP_BAR.promoText}</span>
        </div>
      </div>
    </div>
  );
}

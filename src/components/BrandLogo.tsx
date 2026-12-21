import { useSettings } from '../app/useSettings';

interface BrandLogoProps {
  variant: 'compact' | 'lock';
}

/**
 * Renders the official LifeOS five-pillar symbol alongside a crisp, theme-matched
 * wordmark so the logo blends naturally into both light and dark UI modes.
 */
export function BrandLogo({ variant }: BrandLogoProps) {
  const { settings } = useSettings();
  const isDark = settings.theme === 'dark';
  const symbolSrc = isDark
    ? '/brand/symbol-color-dark.svg'
    : '/brand/symbol-color-light.svg';

  if (variant === 'compact') {
    return (
      <span className="inline-flex items-center gap-2 shrink-0">
        <img
          src={symbolSrc}
          alt=""
          aria-hidden="true"
          className="h-6 w-6 shrink-0"
        />
        <span className="font-display text-base leading-none tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          <span className="font-medium">Life</span>
          <span className="font-extrabold">OS</span>
        </span>
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-3">
      <img
        src={symbolSrc}
        alt=""
        aria-hidden="true"
        className="h-10 w-10 shrink-0"
      />
      <div className="flex flex-col text-left">
        <span className="font-['Manrope',system-ui,sans-serif] text-2xl leading-none tracking-[-0.03em]">
          <span className="font-semibold text-[#0B3D2E] dark:text-white">Life</span>
          <span className="font-extrabold text-[#0E9F6E] dark:text-[#34D399]">OS</span>
        </span>
        <span className="font-['Manrope',system-ui,sans-serif] text-xs font-bold tracking-[0.2em] text-[#5B6B64] dark:text-[#8FB3A3] mt-1.5 uppercase whitespace-nowrap">
          Grow with purpose
        </span>
      </div>
    </div>
  );
}

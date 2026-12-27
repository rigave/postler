import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';

const SIZES = {
  xs: { box: 'h-7 w-7 rounded-lg', icon: 'h-4 w-4', text: 'text-lg' },
  sm: { box: 'h-8 w-8 rounded-[10px]', icon: 'h-[18px] w-[18px]', text: 'text-xl' },
  md: { box: 'h-10 w-10 rounded-xl', icon: 'h-5 w-5', text: 'text-2xl' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6', text: 'text-[28px]' },
};

export default function Logo({ to = '/', size = 'md', light = false, showText = true, className = '', onClick }) {
  const s = SIZES[size] || SIZES.md;
  const content = (
    <>
      <span
        className={`relative grid shrink-0 place-items-center bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-glow ${s.box}`}
      >
        <Zap className={`${s.icon} fill-current`} strokeWidth={1.5} aria-hidden="true" />
      </span>
      {showText && (
        <span className={`font-bold leading-none tracking-[-0.03em] ${s.text} ${light ? 'text-white' : 'text-ink'}`}>
          Postler<span className="text-brand-500">.</span>
        </span>
      )}
    </>
  );

  if (!to) {
    return <span className={`inline-flex items-center gap-2.5 ${className}`}>{content}</span>;
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      aria-label="Postler home"
      className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl ${className}`}
    >
      {content}
    </Link>
  );
}

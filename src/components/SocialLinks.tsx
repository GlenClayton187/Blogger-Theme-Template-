import React from 'react';
import { Instagram, Youtube, Linkedin, Github, Rss } from 'lucide-react';

interface SocialLinksProps {
  size?: 'sm' | 'md';
  showLabels?: boolean;
  className?: string;
}

interface SocialItem {
  id: string;
  label: string;
  ariaLabel: string;
  href: string;
  icon: React.ReactNode;
}

const XBrandIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
    <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
  </svg>
);

export const SocialLinks: React.FC<SocialLinksProps> = ({
  size = 'md',
  showLabels = false,
  className = '',
}) => {
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  const items: SocialItem[] = [
    {
      id: 'x',
      label: 'X',
      ariaLabel: 'Glen-Clayton Johnson on X',
      href: 'https://x.com',
      icon: <XBrandIcon className={iconClass} />,
    },
    {
      id: 'instagram',
      label: 'Instagram',
      ariaLabel: 'Glen-Clayton Johnson on Instagram',
      href: 'https://instagram.com',
      icon: <Instagram className={iconClass} />,
    },
    {
      id: 'youtube',
      label: 'YouTube',
      ariaLabel: 'Glen-Clayton Johnson on YouTube',
      href: 'https://youtube.com',
      icon: <Youtube className={iconClass} />,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      ariaLabel: 'Glen-Clayton Johnson on LinkedIn',
      href: 'https://linkedin.com',
      icon: <Linkedin className={iconClass} />,
    },
    {
      id: 'github',
      label: 'GitHub',
      ariaLabel: 'Glen-Clayton Johnson on GitHub',
      href: 'https://github.com',
      icon: <Github className={iconClass} />,
    },
    {
      id: 'rss',
      label: 'RSS',
      ariaLabel: 'Subscribe to Glen-Clayton Johnson RSS feed',
      href: '/rss.xml',
      icon: <Rss className={iconClass} />,
    },
  ];

  return (
    <div
      className={`flex flex-wrap items-center gap-2 font-sans ${className}`}
      role="navigation"
      aria-label="Glen-Clayton Johnson social media channels"
    >
      {items.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.ariaLabel}
          title={item.ariaLabel}
          className={`inline-flex items-center justify-center gap-1.5 border border-stone-200 dark:border-stone-800 rounded-lg text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-50 hover:border-stone-400 dark:hover:border-stone-600 hover:bg-stone-100/70 dark:hover:bg-stone-900 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500 ${
            showLabels
              ? size === 'sm'
                ? 'min-h-[40px] px-2.5 py-1.5 text-xs'
                : 'min-h-[40px] px-3 py-2 text-xs'
              : size === 'sm'
              ? 'w-10 h-10 sm:w-8 sm:h-8'
              : 'w-10 h-10 sm:w-9 sm:h-9'
          }`}
        >
          {item.icon}
          {showLabels && <span className="font-medium">{item.label}</span>}
        </a>
      ))}
    </div>
  );
};

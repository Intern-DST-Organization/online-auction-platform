import Link from 'next/link';
import { GavelIcon } from '../header/HeaderIcons';
import {
  LockIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  VerifiedBadgeIcon,
} from './FooterIcons';
import {
  FOOTER_BOTTOM,
  FOOTER_BRAND,
  FOOTER_COLUMNS,
  FOOTER_CONTACT,
  FOOTER_TRUST_BADGES,
} from './footer-config';

export function SiteFooter() {
  return (
    <footer className="mt-auto w-full border-t border-outline-variant/50 bg-white">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-4 lg:pr-6">
            <Link
              href={FOOTER_BRAND.href}
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
                <GavelIcon className="h-5 w-5" />
              </span>
              <span className="text-xl font-bold tracking-tight text-primary">
                {FOOTER_BRAND.name}
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-on-surface-variant">
              {FOOTER_BRAND.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {FOOTER_TRUST_BADGES.map((badge) => (
                <span
                  key={badge.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-outline-variant/70 bg-white px-3 py-1.5 text-xs font-medium text-on-surface"
                >
                  {badge.id === 'verified' ? (
                    <VerifiedBadgeIcon className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <LockIcon className="h-4 w-4 text-primary" />
                  )}
                  <span>{badge.label}</span>
                </span>
              ))}
            </div>
          </div>

          {FOOTER_COLUMNS.map((column, index) => (
            <div
              key={column.heading}
              className={index === 0 ? 'lg:col-span-2' : 'lg:col-span-3'}
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                {column.heading}
              </h2>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-on-surface-variant transition-colors hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="lg:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface">
              {FOOTER_CONTACT.heading}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-on-surface-variant">
              <li className="flex items-start gap-2.5">
                <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <a
                  href={FOOTER_CONTACT.hotlineHref}
                  className="transition-colors hover:text-primary"
                >
                  {FOOTER_CONTACT.hotlineLabel}{' '}
                  <strong className="font-semibold text-on-surface">
                    {FOOTER_CONTACT.hotline}
                  </strong>
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <a
                  href={FOOTER_CONTACT.emailHref}
                  className="break-all transition-colors hover:text-primary"
                >
                  {FOOTER_CONTACT.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{FOOTER_CONTACT.address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-outline-variant/50 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-on-surface-variant">
            {FOOTER_BOTTOM.copyright}
          </p>

          <nav
            aria-label="Thông tin pháp lý"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {FOOTER_BOTTOM.legalLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-xs text-on-surface-variant transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

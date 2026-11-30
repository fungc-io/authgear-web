import styles from './LogoMarquee.module.css';

const DEFAULT_CUSTOMER_LOGOS = [
  { src: '/images/demo_customer-logo-Bupa2x.webp', alt: 'Bupa' },
  { src: '/images/logo-CIMIC2x.webp', alt: 'CIMIC' },
  { src: '/images/logo-MTR2x.webp', alt: 'MTR' },
  { src: '/images/logo-HKL2x.webp', alt: 'HKL' },
  { src: '/images/logo-K112x.webp', alt: 'K11' },
  { src: '/images/logo-hkpc2x.webp', alt: 'HKPC' },
  { src: '/images/logo-cornerstone2x.webp', alt: 'Cornerstone' },
  { src: '/images/logo-outback2x.webp', alt: 'Outback' },
  { src: '/images/logo-place2x.webp', alt: 'PLACE' },
] as const;

interface Props {
  readStoryLabel?: string;
  logos?: ReadonlyArray<{ src: string; alt: string }>;
  showReadStoryCta?: boolean;
  rootClassName?: string;
  logoImgClassName?: string;
  customerStoriesHref?: string;
}

export default function LogoMarquee({
  readStoryLabel = 'Read customer story',
  logos: logosProp,
  showReadStoryCta = true,
  rootClassName = 'w-layout-hflex flex-block-85',
  logoImgClassName = 'logo',
  customerStoriesHref = '/customer-stories',
}: Props) {
  const logos = logosProp ?? DEFAULT_CUSTOMER_LOGOS;

  return (
    <div className={`${rootClassName} ${styles.root}`}>
      <div className={styles.viewport}>
        <div className={styles.track}>
          <div className={styles.logosStrip}>
            {logos.map((logo) => (
              <img
                key={logo.src}
                loading="lazy"
                src={logo.src}
                alt={logo.alt}
                className={logoImgClassName}
              />
            ))}
            {logos.map((logo, idx) => (
              <img
                key={`loop-${logo.src}-${idx}`}
                loading="lazy"
                src={logo.src}
                alt=""
                aria-hidden
                className={`${logoImgClassName} ${styles.duplicateLogo}`}
              />
            ))}
          </div>
        </div>
        {showReadStoryCta ? (
          <a
            href={customerStoriesHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`link-block-7 w-inline-block ${styles.ctaLink}`}
          >
            <div>{readStoryLabel}</div>
            <img loading="lazy" src="/images/logo-read-story-arrow.svg" alt="" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

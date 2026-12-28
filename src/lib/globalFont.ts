import { CmsSiteContent } from '../types/cms';
import { resolveCmsMediaRef } from './cmsService';
import { getFontCssFormat } from './mediaUpload';

const DEFAULT_SANS_STACK = '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const DEFAULT_DISPLAY_STACK = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';

export const CURATED_GOOGLE_FONTS = [
  'Plus Jakarta Sans',
  'Inter',
  'Poppins',
  'Montserrat',
  'Outfit',
  'Space Grotesk',
  'Manrope',
  'DM Sans',
  'Lato',
  'Roboto',
  'Raleway',
  'Playfair Display',
  'Sora',
  'Urbanist',
] as const;

function sanitizeFontFamilyName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9\s\-_]/g, '').trim().slice(0, 64);
}

function buildSafeGoogleFontsHref(fontFamily: string, customUrl?: string): string {
  const trimmedUrl = (customUrl || '').trim();
  if (trimmedUrl && /^https:\/\/fonts\.googleapis\.com\/css2?\?/i.test(trimmedUrl)) {
    return trimmedUrl;
  }
  const cleanFamily = sanitizeFontFamilyName(fontFamily);
  if (!cleanFamily) return '';
  const encoded = encodeURIComponent(cleanFamily).replace(/%20/g, '+');
  return `https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;800&display=swap`;
}

let lastAppliedFontSignature = '';

function applyTypographyMetrics(root: HTMLElement, theme?: CmsSiteContent['theme'] | null): void {
  const basePx = Math.max(12, Math.min(22, Number(theme?.baseFontSizePx) || 16));
  const headingScale = Math.max(0.8, Math.min(1.35, Number(theme?.headingScale) || 1));
  const lineHeight = Math.max(1.2, Math.min(2.0, Number(theme?.lineHeight) || 1.5));

  root.style.setProperty('--cms-base-font-size', `${basePx}px`);
  root.style.setProperty('--cms-heading-scale', String(headingScale));
  root.style.setProperty('--cms-line-height', String(lineHeight));
  root.style.fontSize = `${basePx}px`;

  // Scale Tailwind v4 display/heading text scale variables proportionally when headingScale != 1
  if (Math.abs(headingScale - 1) < 0.005) {
    root.style.removeProperty('--text-2xl');
    root.style.removeProperty('--text-3xl');
    root.style.removeProperty('--text-4xl');
    root.style.removeProperty('--text-5xl');
    root.style.removeProperty('--text-6xl');
  } else {
    root.style.setProperty('--text-2xl', `${(1.5 * headingScale).toFixed(3)}rem`);
    root.style.setProperty('--text-3xl', `${(1.875 * headingScale).toFixed(3)}rem`);
    root.style.setProperty('--text-4xl', `${(2.25 * headingScale).toFixed(3)}rem`);
    root.style.setProperty('--text-5xl', `${(3 * headingScale).toFixed(3)}rem`);
    root.style.setProperty('--text-6xl', `${(3.75 * headingScale).toFixed(3)}rem`);
  }
}

/**
 * Applies the CMS Typography configuration globally to the entire document
 * by injecting either a Google Fonts stylesheet or a custom uploaded @font-face rule,
 * updating --font-sans & --font-display, and applying base font size, heading scale, and line height.
 * Memoized by signature so repeated storefront refreshes never re-parse @font-face or cause flicker.
 */
export async function applyGlobalSiteFont(theme?: CmsSiteContent['theme'] | null): Promise<void> {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  applyTypographyMetrics(root, theme);

  const signature = theme
    ? `${theme.fontMode}|${theme.fontFamily || ''}|${theme.googleFontUrl || ''}|${theme.customFontMediaRef || ''}|${theme.customFontFileName || ''}`
    : 'default';

  if (signature === lastAppliedFontSignature) {
    return;
  }

  const googleLinkId = 'cms-google-font-link';
  const customStyleId = 'cms-custom-font-style';

  const existingGoogle = document.getElementById(googleLinkId);
  const existingCustom = document.getElementById(customStyleId);

  if (!theme || theme.fontMode === 'default') {
    existingGoogle?.remove();
    existingCustom?.remove();
    root.style.setProperty('--font-sans', DEFAULT_SANS_STACK);
    root.style.setProperty('--font-display', DEFAULT_DISPLAY_STACK);
    lastAppliedFontSignature = signature;
    return;
  }

  if (theme.fontMode === 'google') {
    existingCustom?.remove();
    const cleanFamily = sanitizeFontFamilyName(theme.fontFamily || 'Plus Jakarta Sans');
    const href = buildSafeGoogleFontsHref(cleanFamily, theme.googleFontUrl);

    if (href) {
      let linkEl = existingGoogle as HTMLLinkElement | null;
      if (!linkEl) {
        linkEl = document.createElement('link');
        linkEl.id = googleLinkId;
        linkEl.rel = 'stylesheet';
        document.head.appendChild(linkEl);
      }
      if (linkEl.href !== href) {
        linkEl.href = href;
      }
    }

    if (cleanFamily) {
      const stack = `"${cleanFamily}", -apple-system, BlinkMacSystemFont, sans-serif`;
      root.style.setProperty('--font-sans', stack);
      root.style.setProperty('--font-display', stack);
    }
    lastAppliedFontSignature = signature;
    return;
  }

  if (theme.fontMode === 'custom_upload' && theme.customFontMediaRef) {
    existingGoogle?.remove();
    const resolvedFontUrl = await resolveCmsMediaRef(theme.customFontMediaRef);
    const isAllowedFontSrc =
      resolvedFontUrl.startsWith('data:') ||
      /^\/api\/media\/[a-zA-Z0-9_-]+\/raw$/.test(resolvedFontUrl);
    if (!resolvedFontUrl || !isAllowedFontSrc) {
      return;
    }

    const customName = sanitizeFontFamilyName(theme.fontFamily || 'KiaCmsCustomFont') || 'KiaCmsCustomFont';
    const format = getFontCssFormat(theme.customFontFileName || '', undefined);

    let styleEl = existingCustom as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = customStyleId;
      document.head.appendChild(styleEl);
    }

    const nextCss = `@font-face {
  font-family: "${customName}";
  src: url("${resolvedFontUrl}") format("${format}");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}`;

    if (styleEl.textContent !== nextCss) {
      styleEl.textContent = nextCss;
    }

    const stack = `"${customName}", -apple-system, BlinkMacSystemFont, sans-serif`;
    root.style.setProperty('--font-sans', stack);
    root.style.setProperty('--font-display', stack);
    lastAppliedFontSignature = signature;
  }
}

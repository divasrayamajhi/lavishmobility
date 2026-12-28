import React, { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import {
  CmsPageBlock,
  CmsPageBlockItem,
  CmsPageKey,
  CmsSiteContent,
} from '../../types/cms';
import { useResolvedMediaUrl, VehicleImage } from '../KiaLogo';

function isDirectVideo(url: string): boolean {
  const u = url.trim().toLowerCase();
  return (
    u.startsWith('/api/media/') ||
    u.startsWith('data:video/') ||
    /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(u)
  );
}

function isEmbedVideo(url: string): boolean {
  return /^https:\/\/(www\.)?(youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/i.test(
    url.trim(),
  );
}

const BlockCardItem: React.FC<{
  item: CmsPageBlockItem;
  isDark: boolean;
  onNavigate: (path: string) => void;
}> = ({ item, isDark, onNavigate }) => {
  const iconSrc = useResolvedMediaUrl(item.iconUrl);

  const handleLink = () => {
    if (!item.link) return;
    if (/^https?:\/\//i.test(item.link)) {
      window.location.href = item.link;
      return;
    }
    onNavigate(item.link);
  };

  return (
    <div
      className={`flex flex-col justify-between p-6 border ${
        isDark
          ? 'border-white/15 bg-white/5 text-white'
          : 'border-slate-200 bg-white text-[#05141F]'
      }`}
    >
      <div>
        {iconSrc && (
          <img
            src={iconSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="mb-4 h-9 w-9 object-contain"
          />
        )}
        <h3 className="text-base font-bold leading-snug">{item.title}</h3>
        {item.description && (
          <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {item.description}
          </p>
        )}
      </div>
      {item.link && (
        <button
          type="button"
          onClick={handleLink}
          className={`mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] ${
            isDark ? 'text-white hover:text-slate-200' : 'text-[#05141F] hover:text-[#BB162B]'
          }`}
        >
          <span>Learn More</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};

const VideoBlockView: React.FC<{ block: CmsPageBlock; isDark: boolean }> = ({ block, isDark }) => {
  const videoSrc = useResolvedMediaUrl(block.videoUrl);
  const posterSrc = useResolvedMediaUrl(block.imageUrl);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-10 sm:py-16">
      {(block.kicker || block.heading || block.body) && (
        <div className="mb-8 max-w-2xl">
          {block.kicker && (
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#BB162B]">
              {block.kicker}
            </p>
          )}
          {block.heading && (
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
              {block.heading}
            </h2>
          )}
          {block.body && (
            <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {block.body}
            </p>
          )}
        </div>
      )}
      <div className="aspect-[16/9] w-full overflow-hidden border border-slate-200/20 bg-black">
        {videoSrc && isDirectVideo(videoSrc) ? (
          <video
            src={videoSrc}
            poster={posterSrc || undefined}
            controls
            playsInline
            className="h-full w-full object-contain bg-black"
          />
        ) : videoSrc && isEmbedVideo(videoSrc) ? (
          <iframe
            src={videoSrc}
            title={block.heading || 'Video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : posterSrc ? (
          <img
            src={posterSrc}
            alt={block.heading || 'Video poster'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
            Attach a video file or embed URL in the CMS Page Editor.
          </div>
        )}
      </div>
    </div>
  );
};

const FaqBlockView: React.FC<{ block: CmsPageBlock; isDark: boolean }> = ({ block, isDark }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const items = block.items || [];

  return (
    <div className="mx-auto max-w-[960px] px-4 py-12 sm:px-10 sm:py-16">
      {block.kicker && (
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#BB162B]">
          {block.kicker}
        </p>
      )}
      {block.heading && (
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">{block.heading}</h2>
      )}
      {block.body && (
        <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{block.body}</p>
      )}

      <div className={`mt-8 divide-y ${isDark ? 'divide-white/15 border-y border-white/15' : 'divide-slate-200 border-y border-slate-200'}`}>
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.id || idx}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left"
              >
                <span className="text-sm font-bold sm:text-base">{item.title}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {isOpen && (
                <div
                  className={`pb-5 text-sm leading-relaxed whitespace-pre-line ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {item.description}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const CmsSingleBlock: React.FC<{
  block: CmsPageBlock;
  onNavigate: (path: string) => void;
}> = ({ block, onNavigate }) => {
  const theme = block.theme || 'light';
  const isDark = theme === 'dark';
  const sectionBg =
    theme === 'dark'
      ? 'bg-[#05141F] text-white'
      : theme === 'gray'
        ? 'bg-[#F5F6F8] text-[#05141F]'
        : 'bg-white text-[#05141F]';

  const handleCta = (link?: string) => {
    if (!link) return;
    if (/^https?:\/\//i.test(link)) {
      window.location.href = link;
      return;
    }
    onNavigate(link);
  };

  if (block.type === 'video') {
    return (
      <section className={sectionBg}>
        <VideoBlockView block={block} isDark={isDark} />
      </section>
    );
  }

  if (block.type === 'faq') {
    return (
      <section className={sectionBg}>
        <FaqBlockView block={block} isDark={isDark} />
      </section>
    );
  }

  if (block.type === 'cta_banner') {
    return (
      <section className={sectionBg}>
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-10 sm:py-16">
          <div
            className={`flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-12 ${
              isDark ? 'border border-white/15 bg-white/5' : 'bg-[#05141F] text-white'
            }`}
          >
            <div className="max-w-2xl">
              {block.kicker && (
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#BB162B]">
                  {block.kicker}
                </p>
              )}
              {block.heading && (
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {block.heading}
                </h2>
              )}
              {block.body && (
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                  {block.body}
                </p>
              )}
            </div>
            {block.ctaLabel && block.ctaLink && (
              <button
                type="button"
                onClick={() => handleCta(block.ctaLink)}
                className="inline-flex shrink-0 items-center gap-2 bg-[#BB162B] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#9B1022]"
              >
                <span>{block.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (block.type === 'cards_grid') {
    const items = block.items || [];
    return (
      <section className={sectionBg}>
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-10 sm:py-16">
          {block.kicker && (
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#BB162B]">
              {block.kicker}
            </p>
          )}
          {block.heading && (
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
              {block.heading}
            </h2>
          )}
          {block.body && (
            <p className={`mt-2 max-w-2xl text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {block.body}
            </p>
          )}
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => (
              <BlockCardItem key={item.id || idx} item={item} isDark={isDark} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (block.type === 'image_text') {
    const imgCol = (
      <div className="aspect-[16/10] w-full overflow-hidden bg-slate-200">
        {block.imageUrl ? (
          <VehicleImage
            src={block.imageUrl}
            alt={block.heading || 'Section image'}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
            No image uploaded
          </div>
        )}
      </div>
    );

    const textCol = (
      <div className="flex flex-col justify-center">
        {block.kicker && (
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#BB162B]">
            {block.kicker}
          </p>
        )}
        {block.heading && (
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">{block.heading}</h2>
        )}
        {block.body && (
          <p
            className={`mt-4 text-sm leading-relaxed whitespace-pre-line ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {block.body}
          </p>
        )}
        {block.ctaLabel && block.ctaLink && (
          <div className="mt-6">
            <button
              type="button"
              onClick={() => handleCta(block.ctaLink)}
              className={`inline-flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] transition ${
                isDark
                  ? 'bg-white text-[#05141F] hover:bg-slate-200'
                  : 'bg-[#05141F] text-white hover:bg-[#BB162B]'
              }`}
            >
              <span>{block.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    );

    return (
      <section className={sectionBg}>
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-8 px-4 py-12 sm:px-10 sm:py-16 lg:grid-cols-2 lg:gap-14">
          {block.imagePosition === 'right' ? (
            <>
              {textCol}
              {imgCol}
            </>
          ) : (
            <>
              {imgCol}
              {textCol}
            </>
          )}
        </div>
      </section>
    );
  }

  // Default: rich_text
  return (
    <section className={sectionBg}>
      <div className="mx-auto max-w-[960px] px-4 py-12 sm:px-10 sm:py-16">
        {block.kicker && (
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#BB162B]">
            {block.kicker}
          </p>
        )}
        {block.heading && (
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">{block.heading}</h2>
        )}
        {block.body && (
          <div
            className={`mt-4 space-y-3 text-sm leading-relaxed whitespace-pre-line ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {block.body}
          </div>
        )}
        {block.ctaLabel && block.ctaLink && (
          <div className="mt-6">
            <button
              type="button"
              onClick={() => handleCta(block.ctaLink)}
              className={`inline-flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] transition ${
                isDark
                  ? 'bg-white text-[#05141F] hover:bg-slate-200'
                  : 'bg-[#05141F] text-white hover:bg-[#BB162B]'
              }`}
            >
              <span>{block.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

interface CmsPageShellProps {
  pageKey: CmsPageKey;
  siteContent: CmsSiteContent;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

/**
 * WordPress-style wrapper for every subpage under Buy, Service, and Discover Kia.
 * Renders optional CMS Hero Banner + custom blocks above/below the page's built-in module.
 */
export const CmsPageShell: React.FC<CmsPageShellProps> = ({
  pageKey,
  siteContent,
  onNavigate,
  children,
}) => {
  const cfg = siteContent.pages.pageConfigs?.[pageKey];
  const heroBg = useResolvedMediaUrl(cfg?.heroImageUrl);
  const aboveBlocks = (cfg?.blocks || []).filter((b) => b.placement === 'above');
  const belowBlocks = (cfg?.blocks || []).filter((b) => b.placement !== 'above');

  return (
    <div>
      {cfg?.heroEnabled && (
        <section className="relative overflow-hidden bg-[#05141F] text-white">
          {heroBg && (
            <img
              src={heroBg}
              alt={cfg.heroEyebrow || 'Page Banner'}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
          <div
            className="absolute inset-0 bg-[#05141F]"
            style={{ opacity: Math.max(0.2, Math.min(0.9, (cfg.heroOverlayOpacity ?? 55) / 100)) }}
          />
          <div className="relative z-10 mx-auto max-w-[1280px] px-4 py-14 sm:px-10 sm:py-20">
            {cfg.heroEyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F87171]">
                {cfg.heroEyebrow}
              </p>
            )}
            {cfg.introText && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base whitespace-pre-line">
                {cfg.introText}
              </p>
            )}
          </div>
        </section>
      )}

      {!cfg?.heroEnabled && cfg?.introText && (
        <div className="border-b border-slate-100 bg-[#F7F8FA]">
          <div className="mx-auto max-w-[1280px] px-4 py-4 text-sm text-slate-600 sm:px-10 whitespace-pre-line">
            {cfg.introText}
          </div>
        </div>
      )}

      {aboveBlocks.map((block) => (
        <CmsSingleBlock key={block.id} block={block} onNavigate={onNavigate} />
      ))}

      {children}

      {belowBlocks.map((block) => (
        <CmsSingleBlock key={block.id} block={block} onNavigate={onNavigate} />
      ))}
    </div>
  );
};

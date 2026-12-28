import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { CmsSiteContent, NEPAL_PROVINCES, Offer, OfferCategory, Showroom } from '../../types/cms';
import { VehicleImage } from '../KiaLogo';
import { NepalMap } from '../NepalMap';

// ============================================================================
// 1. Find a Dealer Page (#/dealers — Screenshot 42)
// ============================================================================
export const FindDealerPage: React.FC<{
  showrooms: Showroom[];
  siteContent: CmsSiteContent;
}> = ({ showrooms, siteContent }) => {
  const [search, setSearch] = useState('');
  const [province, setProvince] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const dealers = useMemo(
    () =>
      showrooms.filter(
        (s) => s.facilityType === 'Showroom' || s.facilityType === 'Showroom & Service',
      ),
    [showrooms],
  );

  const filtered = useMemo(() => {
    return dealers.filter((d) => {
      if (province !== 'ALL' && d.province !== province) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          d.name.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          d.address.toLowerCase().includes(q) ||
          d.province.toLowerCase().includes(q) ||
          d.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [dealers, province, search]);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-10 sm:py-12">
        <h1 className="text-2xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {siteContent.pages.dealersTitle}
        </h1>

        {/* Search & Province Row (Screenshot 42) */}
        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-8">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#05141F]">
              {siteContent.pages.dealersSearchLabel || 'SEARCH'}
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={siteContent.pages.dealersSearchPlaceholder || 'Name, town or district'}
              className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] placeholder:text-slate-400 focus:border-[#05141F] focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#05141F]">
              {siteContent.pages.dealersProvinceLabel || 'PROVINCE'}
            </label>
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#05141F] focus:border-[#05141F] focus:outline-none"
            >
              <option value="ALL">All Provinces</option>
              {NEPAL_PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Showing {filtered.length} {filtered.length === 1 ? 'dealer' : 'dealers'}
        </p>

        {/* 50/50 Split: Left Dark-Header Dealer Table (Desktop) / Card List (Mobile) | Right Interactive Nepal Map */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            {/* Mobile Tap-Friendly Dealer Cards */}
            <div className="space-y-2.5 sm:hidden">
              {filtered.map((dealer) => {
                const isSelected = selectedId === dealer.id;
                return (
                  <button
                    key={dealer.id}
                    type="button"
                    onClick={() => setSelectedId(dealer.id)}
                    className={`w-full border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#05141F] bg-[#F5F6F8]'
                        : 'border-slate-200 bg-white active:bg-[#F7F7F7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-bold text-[#05141F]">{dealer.name}</p>
                      <span className="shrink-0 bg-[#05141F] px-2 py-0.5 text-[10px] font-semibold text-white">
                        {dealer.city}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-slate-700">{dealer.phone}</p>
                    {dealer.address && (
                      <p className="mt-1 text-xs text-slate-500">{dealer.address}</p>
                    )}
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <div className="border border-slate-200 bg-[#F7F7F7] p-8 text-center text-sm text-slate-500">
                  No authorized dealers match your search.
                </div>
              )}
            </div>

            {/* Tablet & Desktop Dark-Header Table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="bg-[#05141F] text-white">
                    <th className="px-4 py-3.5 font-semibold">Name</th>
                    <th className="px-4 py-3.5 font-semibold">Contact Number</th>
                    <th className="px-4 py-3.5 font-semibold">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((dealer, idx) => {
                    const isSelected = selectedId === dealer.id;
                    return (
                      <tr
                        key={dealer.id}
                        onClick={() => setSelectedId(dealer.id)}
                        className={`cursor-pointer transition ${
                          isSelected
                            ? 'bg-slate-200/80'
                            : idx % 2 === 0
                              ? 'bg-white hover:bg-[#F7F7F7]'
                              : 'bg-[#F8F8F8] hover:bg-[#EFEFEF]'
                        }`}
                      >
                        <td className="px-4 py-4 font-medium text-[#05141F]">{dealer.name}</td>
                        <td className="px-4 py-4 text-slate-700">{dealer.phone}</td>
                        <td className="px-4 py-4 text-slate-700">{dealer.city}</td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-10 text-center text-slate-500">
                        No authorized dealers match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-24">
              <NepalMap
                locations={filtered}
                selectedId={selectedId}
                onSelect={(loc) => setSelectedId(loc.id)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. News & PR Page (#/news — Screenshot 34)
// ============================================================================
const NEWS_BANNERS: Record<OfferCategory, string> = {
  PRESS: '/src/assets/images/kia_seltos_1798353082246.jpg',
  EVENTS: '/src/assets/images/kia_sonet_1798353082860.jpg',
  OFFERS: '/src/assets/images/hero_kia_ev6_1798353079932.jpg',
  RECALLS: '/src/assets/images/hero_kia_ev9_1798353080835.jpg',
};

export const NewsAndPrPage: React.FC<{
  offers: Offer[];
  siteContent: CmsSiteContent;
}> = ({ offers, siteContent }) => {
  const [filter, setFilter] = useState<'ALL' | OfferCategory>('ALL');
  const [reading, setReading] = useState<Offer | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return offers;
    return offers.filter((item) => item.category === filter);
  }, [offers, filter]);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-10 sm:py-14">
        {/* Centered Title (Screenshot 34) */}
        <h1 className="text-center text-3xl font-bold tracking-tight text-[#05141F] sm:text-4xl">
          {siteContent.pages.newsTitle}
        </h1>
        {siteContent.pages.newsSubtitle && (
          <p className="mt-2 text-center text-sm text-slate-500">
            {siteContent.pages.newsSubtitle}
          </p>
        )}

        {/* Exact 5 Filter Tabs: ALL | PRESS | EVENTS | OFFERS | RECALLS */}
        <div className="no-scrollbar mt-7 flex items-center gap-2 overflow-x-auto pb-1 sm:mt-10 sm:flex-wrap">
          {(['ALL', 'PRESS', 'EVENTS', 'OFFERS', 'RECALLS'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`shrink-0 px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] transition sm:px-5 ${
                  active
                    ? 'bg-[#05141F] text-white'
                    : 'bg-[#F7F7F7] text-[#05141F] hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* 3-Column Card Grid matching Screenshot 34 */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              onClick={() => setReading(item)}
              className="group flex cursor-pointer flex-col border border-slate-200 bg-white transition hover:border-[#05141F]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                <VehicleImage
                  src={item.imageUrl || NEWS_BANNERS[item.category] || NEWS_BANNERS.PRESS}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C81E2B]">
                    {item.category}
                  </p>
                  <h2 className="mt-2 text-base font-bold leading-snug text-[#05141F] group-hover:underline">
                    {item.title}
                  </h2>
                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-slate-500">
                    {item.summary}
                  </p>
                </div>
                <p className="mt-5 text-[11px] text-slate-400">{item.validUntil}</p>
              </div>
            </article>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full border border-slate-200 bg-[#F7F7F7] p-12 text-center text-sm text-slate-500">
              No articles published in this category yet.
            </div>
          )}
        </div>
      </div>

      {/* Article Reader Modal */}
      {reading && (
        <div
          onClick={() => setReading(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto bg-white shadow-2xl"
          >
            <div className="relative aspect-[16/8] w-full bg-slate-900">
              <VehicleImage
                src={reading.imageUrl || NEWS_BANNERS[reading.category] || NEWS_BANNERS.PRESS}
                alt={reading.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setReading(null)}
                className="absolute right-4 top-4 bg-[#05141F]/80 p-2 text-white hover:bg-[#05141F]"
                aria-label="Close article"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#C81E2B]">
                  {reading.category}
                </span>
                <span className="text-xs text-slate-400">{reading.validUntil}</span>
              </div>
              <h2 className="mt-2 text-xl font-bold text-[#05141F] sm:text-2xl">{reading.title}</h2>
              {reading.highlightMetric && (
                <p className="mt-3 inline-block bg-[#F7F7F7] px-3 py-1 text-xs font-semibold text-[#05141F]">
                  {reading.highlightMetric}
                </p>
              )}
              <p className="mt-5 text-sm leading-relaxed text-slate-700">{reading.details}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Newspaper,
  ExternalLink,
  Flame,
  Search,
  Info,
} from 'lucide-react';
import { getNews } from '../services/api';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';
import { ImpactBadge, SentimentBadge } from '../components/Common/StockBadge';

export const NewsIntelligencePage = () => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [impactFilter, setImpactFilter] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setLoading(true);
        const params = { limit: 50 };
        if (impactFilter) params.impact = impactFilter;
        if (sentimentFilter) params.sentiment = sentimentFilter;
        if (categoryFilter) params.category = categoryFilter;

        const res = await getNews(params);
        setNews(res.data.data || []);
      } catch (err) {
        setError(err.message || 'Failed to load news feed');
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [impactFilter, sentimentFilter, categoryFilter]);

  const filteredNews = news.filter((item) => {
    if (search) {
      const q = search.toUpperCase();
      return (
        item.symbol.includes(q) ||
        item.companyName.toUpperCase().includes(q) ||
        item.headline.toUpperCase().includes(q)
      );
    }
    return true;
  });

  const featuredNews = filteredNews.filter(n => n.impact === 'High').slice(0, 2);
  const regularNews = filteredNews.filter(n => !featuredNews.some(fn => (fn._id || fn.headline) === (n._id || n.headline)));

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="border-b border-[#223148] pb-3.5">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Newspaper className="w-5 h-5 text-[#00C087]" />
          <span>F&O Financial News Intelligence</span>
        </h1>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          Curated corporate developments, order announcements, legal rulings, and management updates from verified financial publishers
        </p>
      </div>

      {/* Algorithmic Sentiment Disclaimer */}
      <div className="p-3 rounded-lg bg-[#4F8CFF]/10 border border-[#4F8CFF]/25 text-xs text-[#94A3B8] flex items-start space-x-2.5">
        <Info className="w-4 h-4 text-[#4F8CFF] shrink-0 mt-0.5" />
        <div className="leading-relaxed text-[11px]">
          <strong className="text-white">Editorial Sentiment Notice:</strong> Sentiment tags are algorithmically categorized as an analytical research aid and do not constitute verified financial fact. Always verify official corporate disclosures via company filings on NSE/BSE.
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search headline or symbol..."
            className="w-full bg-[#080D17] border border-[#223148] rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={impactFilter}
            onChange={(e) => setImpactFilter(e.target.value)}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Impacts</option>
            <option value="High">High Impact</option>
            <option value="Medium">Medium Impact</option>
            <option value="Low">Low Impact</option>
          </select>

          <select
            value={sentimentFilter}
            onChange={(e) => setSentimentFilter(e.target.value)}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Sentiments</option>
            <option value="Positive">Positive Sentiment</option>
            <option value="Neutral">Neutral Sentiment</option>
            <option value="Negative">Negative Sentiment</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Categories</option>
            <option value="Earnings">Earnings & Results</option>
            <option value="Contracts">Contracts & Orders</option>
            <option value="Mergers">M&A</option>
            <option value="Regulatory">Regulatory & SEBI</option>
            <option value="Expansion">Business Expansion</option>
          </select>

          {(search || impactFilter || sentimentFilter || categoryFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setImpactFilter('');
                setSentimentFilter('');
                setCategoryFilter('');
              }}
              className="text-xs text-[#FF5364] hover:underline px-2 py-1 font-semibold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Fetching financial intelligence wire..." />
      ) : error ? (
        <EmptyState title="Error Loading Dispatches" message={error} />
      ) : filteredNews.length === 0 ? (
        <EmptyState title="No Financial Articles Found" message="Try relaxing your impact or sentiment filter." />
      ) : (
        <div className="space-y-4">
          {/* Featured High-Impact News Banner */}
          {featuredNews.length > 0 && !categoryFilter && (
            <div>
              <div className="flex items-center space-x-1.5 text-[10px] font-bold text-[#FF5364] uppercase tracking-wider mb-2 font-mono">
                <Flame className="w-3.5 h-3.5" />
                <span>Featured Market-Moving Disclosures</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {featuredNews.map((fn) => (
                  <div
                    key={fn._id || fn.headline}
                    className="bg-[#111C2C] border-l-4 border-l-[#FF5364] border-y border-r border-[#223148] rounded-r-lg p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <Link to={`/stocks/${fn.symbol}`} className="font-bold text-sm text-[#4F8CFF] hover:underline">
                          {fn.symbol}
                        </Link>
                        <div className="flex items-center space-x-1.5">
                          <ImpactBadge impact={fn.impact} />
                          <SentimentBadge sentiment={fn.sentiment} />
                        </div>
                      </div>
                      <h3 className="text-sm font-bold text-white mb-1.5 leading-snug">{fn.headline}</h3>
                      <p className="text-xs text-[#94A3B8] leading-relaxed line-clamp-2">{fn.summary}</p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#223148] flex items-center justify-between text-[10px] text-[#94A3B8] font-mono">
                      <span>{fn.publisher} • {new Date(fn.publishedAt).toLocaleDateString('en-IN')}</span>
                      <a
                        href={fn.originalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#4F8CFF] hover:underline inline-flex items-center font-sans font-medium"
                      >
                        <span>Full Article</span>
                        <ExternalLink className="w-2.5 h-2.5 ml-1" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Regular News Feed List */}
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg divide-y divide-[#223148]/60">
            {regularNews.map((article) => (
              <div key={article._id || article.headline} className="p-3.5 hover:bg-[#152236]/50 transition flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center space-x-2">
                    <Link to={`/stocks/${article.symbol}`} className="font-bold text-xs text-[#4F8CFF] hover:underline">
                      {article.symbol}
                    </Link>
                    <span className="text-[10px] text-white font-medium truncate max-w-xs">{article.companyName}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#080D17] border border-[#223148] text-purple-400 font-mono">
                      {article.category}
                    </span>
                    <ImpactBadge impact={article.impact} />
                    <SentimentBadge sentiment={article.sentiment} />
                  </div>
                  <h4 className="text-xs font-semibold text-white leading-snug">{article.headline}</h4>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed line-clamp-2 max-w-4xl">{article.summary}</p>
                </div>

                <div className="md:text-right shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-[#223148]">
                  <span className="text-[10px] text-[#94A3B8] font-mono block">
                    {article.publisher}
                  </span>
                  <span className="text-[10px] text-white font-mono block mt-0.5">
                    {new Date(article.publishedAt).toLocaleDateString('en-IN')}
                  </span>
                  <a
                    href={article.originalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#4F8CFF] hover:underline text-[10px] inline-flex items-center font-medium mt-1"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

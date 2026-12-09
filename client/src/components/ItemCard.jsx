import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageSearch, ArrowUpRight } from 'lucide-react';
import {
  STATUS_SHORT_LABELS,
  STATUS_TEXT_COLORS,
  formatShortDate,
} from '../utils/constants.js';

export default function ItemCard({ item }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(item.publicImageUrl) && !imgFailed;

  const typeLabel = item.reportType === 'FOUND' ? 'Found Item' : 'Lost Item';
  const statusLabel = STATUS_SHORT_LABELS[item.status] || item.status;
  const statusColor = STATUS_TEXT_COLORS[item.status] || 'text-slate-700';

  return (
    <Link
      to={`/items/${encodeURIComponent(item.itemReference)}`}
      className="group flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden relative">
        {showImage ? (
          <img
            src={item.publicImageUrl}
            alt={item.itemName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-500 p-6 text-center">
            <PackageSearch className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
            <span className="text-xs font-medium text-slate-500">{item.category}</span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">
            {typeLabel} <span aria-hidden="true">&middot;</span> {item.category}
          </span>
          <span className={`font-semibold whitespace-nowrap shrink-0 ${statusColor}`}>
            {statusLabel}
          </span>
        </div>

        <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
          {item.itemName}
        </h3>

        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 leading-relaxed flex-1">
          {item.description}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs text-slate-500">
          <span className="truncate">{item.location}</span>
          <span className="tabular-nums whitespace-nowrap shrink-0 flex items-center gap-1">
            {formatShortDate(item.lostOrFoundDate)}
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

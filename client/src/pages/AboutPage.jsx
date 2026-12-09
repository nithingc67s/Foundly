import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">About Foundly</h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed">
          Foundly is a civic-grade public lost and found registry built to reunite owners with
          misplaced belongings quickly, safely, and without forcing people to register accounts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-slate-200 pt-8">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Zero-Account Public Access</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Anyone can file a lost report, publish a found item, or submit a claim immediately.
            Each report generates a unique public reference alongside a one-time cryptographic
            tracking secret so reporters retain private control over claim verification.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Anti-Fraud Ownership Verification</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Finders keep specific identifying details private at submission time. Claimants must
            independently describe those hidden traits before contact details are unlocked or an
            item transitions to approved status.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Ready to file or search a report?</h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Browse active community listings or report a misplaced item in minutes.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/explore"
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            Explore Items
          </Link>
          <Link
            to="/report-lost"
            className="px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
          >
            Report Lost
          </Link>
        </div>
      </div>
    </div>
  );
}

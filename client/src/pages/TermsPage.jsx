export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Terms and Conditions</h1>
      <p className="text-sm text-slate-500">Last Updated: December 2026</p>

      <section className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="text-lg font-bold text-slate-900">1. Honest Reporting &amp; Claim Integrity</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Users agree to submit accurate descriptions for lost or found items and to initiate
          ownership claims strictly for property they genuinely own or represent. Fraudulent claims,
          automated spam, and false reports are subject to immediate removal and rate limiting.
        </p>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="text-lg font-bold text-slate-900">2. Safe Public Handoffs</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Foundly facilitates verification between item owners and finders. When coordinating an
          approved return, participants are encouraged to meet at staffed transit desks, community
          centers, or well-lit public venues.
        </p>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="text-lg font-bold text-slate-900">3. Moderation Rights</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Authorized platform moderators reserve the right to archive expired listings, flag spam
          submissions, and review disputed claims in accordance with public safety standards.
        </p>
      </section>
    </div>
  );
}

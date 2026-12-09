export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Effective Date: December 2026</p>

      <section className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="text-lg font-bold text-slate-900">1. Data Minimization &amp; No Public Accounts</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Foundly does not require public visitors to create accounts, passwords, or persistent
          profiles. We collect only the item metadata, optional photos, and encrypted contact details
          necessary to coordinate item verification and return.
        </p>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="text-lg font-bold text-slate-900">2. Encryption of Sensitive Details</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Reporter contact information, secret identifying characteristics, and claimant verification
          answers are encrypted at rest using AES-256-GCM before storage in MongoDB. Private
          tracking secrets are hashed with SHA-256 and never stored in plaintext.
        </p>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-6">
        <h2 className="text-lg font-bold text-slate-900">3. Retention &amp; Automatic Archiving</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Unresolved public listings are automatically archived after 90 days by background worker
          schedules, and orphaned upload artifacts are purged regularly. Administrative actions are
          logged to retain accountability without exposing private user answers publicly.
        </p>
      </section>
    </div>
  );
}

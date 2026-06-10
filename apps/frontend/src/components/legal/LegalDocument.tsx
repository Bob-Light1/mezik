interface LegalSection {
  heading: string;
  body: string;
}

interface LegalDocumentProps {
  title: string;
  /** Pre-formatted "last updated" line, localized by the caller. */
  lastUpdated: string;
  /** Short banner flagging that the copy is not yet final. */
  draftNotice: string;
  sections: LegalSection[];
}

/**
 * Presentational shell for the legal pages: a titled, single-column document
 * with a draft banner and a list of headed sections. Content and localization
 * are supplied by the page so this stays a pure layout.
 */
export function LegalDocument({ title, lastUpdated, draftNotice, sections }: LegalDocumentProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="font-[var(--font-display)] text-3xl font-semibold text-text-primary">
        {title}
      </h1>
      <p className="mt-2 text-sm text-text-secondary">{lastUpdated}</p>

      <p className="mt-6 rounded-lg border border-border bg-bg-elevated px-4 py-3 text-sm text-text-secondary">
        {draftNotice}
      </p>

      <div className="mt-10 flex flex-col gap-8">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-lg font-medium text-text-primary">{section.heading}</h2>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-text-secondary">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}

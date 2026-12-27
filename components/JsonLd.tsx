// Structured data for one page, as a plain <script> in the static HTML (see
// StructuredData.tsx for why not next/script). The graph is built at build
// time from the catalogue and lib/site.ts, never from anything a visitor
// sends; "<" is still escaped so no value can close the script early.
export default function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export function SourceLink({ version, url }: { version: string; url: string | null }) {
  return (
    <span className="text-xs text-muted">
      rule {version}
      {url ? (
        <>
          {" · "}
          <a href={url} target="_blank" rel="noreferrer" className="underline hover:no-underline focus-visible:no-underline">
            source ↗
          </a>
        </>
      ) : (
        ". Officer discretion, no published rule"
      )}
    </span>
  );
}

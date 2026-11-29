import type { Lang } from "@contracts/types";
import { COUNCIL_NAME, LANGS, SCRIPTED_LABEL, SYNTHETIC_LABEL, sessionRef, type Strings } from "./strings";
import { HEADING, LABEL, TAG } from "./ui";

// 15px with a fixed line-height, so the Arabic label sits centred in its 48px button.
const SMALL_BUTTON = "text-sm leading-[1.2]";

interface Props {
  caseId: string;
  lang: Lang;
  onLang: (lang: Lang) => void;
  t: Strings;
  scripted: boolean;
}

// Always on screen: the fictional council's name, the case reference, the honesty tags and the language picker.
export function Header({ caseId, lang, onLang, t, scripted }: Props) {
  return (
    <header className="shrink-0 border-b border-(--hairline) px-4 pb-3 pt-3">
      <p className={HEADING}>
        <bdi>{COUNCIL_NAME}</bdi>
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className={`text-muted ${LABEL}`}>
          {t.caseRef} <bdi>{sessionRef(caseId)}</bdi>
        </p>
        <span dir="ltr" lang="en" title={t.synthetic} className={TAG}>
          {SYNTHETIC_LABEL}
        </span>
        {scripted && (
          <span dir="ltr" lang="en" title={t.scripted} className={TAG}>
            {SCRIPTED_LABEL}
          </span>
        )}
      </div>

      <div
        role="group"
        aria-label={t.language}
        className="mt-3 grid grid-cols-3 overflow-hidden rounded-panel border border-ink"
      >
        {LANGS.map((l, i) => {
          const active = l.code === lang;
          return (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              aria-pressed={active}
              onClick={() => onLang(l.code)}
              className={`min-h-12 px-2 ${SMALL_BUTTON} ${i > 0 ? "border-s border-ink" : ""} ${
                active ? "bg-ink font-medium text-paper-warm" : "bg-paper-warm text-ink"
              }`}
            >
              {l.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}


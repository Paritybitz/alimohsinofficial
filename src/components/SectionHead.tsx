interface SectionHeadProps {
  /** A kanji numeral: 序 一 二 三 四 結 */
  mark: string
  /** Its reading, for screen readers. */
  markLabel: string
  label: string
  title: string
  intro?: string
  titleId: string
}

/** Each chapter opens the same way: a numeral, a vertical label, a title. */
export function SectionHead({ mark, markLabel, label, title, intro, titleId }: SectionHeadProps) {
  return (
    <div className="head">
      <div className="head__rail" aria-hidden="true">
        <span className="head__mark" lang="ja" title={markLabel}>
          {mark}
        </span>
        <span className="head__label">{label}</span>
      </div>
      <div className="head__main">
        <h2 id={titleId} className="head__title">
          {title}
        </h2>
        {intro && <p className="head__intro">{intro}</p>}
      </div>
    </div>
  )
}

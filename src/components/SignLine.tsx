import { urduName } from '../data/brandMarks'
import { offer } from '../data/portfolio'
import { goTo } from '../lib/nav'

/**
 * The one way in, drawn as the line you sign on: علی signs it in red ink on
 * arrival, and again when you reach for it. A real link to #book.
 */
export function SignLine() {
  return (
    <a
      className="signline"
      href="#book"
      onClick={(e) => {
        e.preventDefault()
        goTo('book')
      }}
    >
      <span className="signline__line" aria-hidden="true">
        <span className="signline__x">×</span>
        <svg className="signline__ali" viewBox="820 176 380 548" focusable="false">
          <g transform={urduName.transform} fill="currentColor">
            <path d={urduName.paths[1]} />
          </g>
        </svg>
      </span>
      <span className="signline__words">{offer.cta}</span>
    </a>
  )
}

/**
 * One way to move to a part of the page from anywhere (hero, header, the
 * calls to action between sections). Site registers the smooth-scroll jump;
 * until it does, a plain scroll works.
 */
type Jump = (id: string) => void

let jump: Jump | null = null

export function setJump(fn: Jump | null) {
  jump = fn
}

export function goTo(id: string) {
  if (jump) jump(id)
  else document.getElementById(id)?.scrollIntoView()
}

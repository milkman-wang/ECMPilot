export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return } catch {}
  }
  const input = document.createElement('textarea')
  input.value = text
  input.style.position = 'fixed'
  input.style.left = '-200vw'
  document.body.append(input)
  const old = document.activeElement
  try {
    input.select()
    if (!document.execCommand('copy')) throw Error('Cannot copy')
  } finally {
    input.remove()
    old?.focus({ preventScroll: true })
  }
}

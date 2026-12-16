import './install.css'

interface InstallPrompt extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const appleDevice = /iPhone|iPad|iPod/u

function instructions(ios: boolean) {
  const dialog = document.createElement('dialog')
  dialog.className = 'install-guide'
  dialog.setAttribute('aria-labelledby', 'install-title')
  const share =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5l4-4 4 4M12 1v13M7 9H4v13h16V9h-3"/></svg>'
  const steps = ios
    ? `<li>In Safari, tap <b>Share</b> ${share} in the toolbar or page menu.</li>
       <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
       <li>Turn on <b>Open as Web App</b> if shown, then tap <b>Add</b>.</li>`
    : `<li>Open this page in <b>Chrome</b>.</li>
       <li>Tap the <b>⋮</b> menu and choose <b>Add to Home screen</b>.</li>
       <li>Choose <b>Install</b> and confirm.</li>`
  dialog.innerHTML = `<header><img src="/icon-180.png" alt="" width="50" height="50">
    <h2 id="install-title">Install Stick MMO</h2></header>
    <ol>${steps}</ol><form method="dialog"><button type="submit">Got it</button></form>`
  document.body.append(dialog)
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  dialog.showModal()
  return dialog
}

export function offerInstall() {
  const badge = document.querySelector('aside')
  const manifest = Array.from(document.querySelectorAll('link')).some((link) => link.rel === 'manifest')
  if (!(badge && manifest && window.isSecureContext)) {
    return
  }
  const ios =
    appleDevice.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!(ios || matchMedia('(pointer: coarse)').matches)) {
    return
  }

  const installed = matchMedia(
    '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)'
  )
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'install-app'
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/></svg>Install App`
  let pending: InstallPrompt | undefined
  let guide: HTMLDialogElement | undefined
  let added = false
  function refresh() {
    button.hidden = added || installed.matches || ('standalone' in navigator && navigator.standalone === true)
    if (button.hidden) {
      guide?.close()
    }
  }
  refresh()
  badge.append(button)
  installed.addEventListener('change', refresh)
  window.addEventListener('pageshow', refresh)
  window.addEventListener('appinstalled', () => {
    added = true
    pending = undefined
    refresh()
  })
  window.addEventListener('beforeinstallprompt', (event) => {
    if (button.hidden || ios) {
      return
    }
    event.preventDefault()
    pending = event as InstallPrompt
  })
  button.addEventListener('click', () => {
    if (!pending) {
      guide = instructions(ios)
      return
    }
    const request = pending
    pending = undefined
    button.disabled = true
    request
      .prompt()
      .then(({ outcome }) => {
        if (outcome === 'accepted') {
          added = true
        }
      })
      .catch(() => {
        if (!button.hidden) {
          guide = instructions(ios)
        }
      })
      .finally(() => {
        button.disabled = false
        refresh()
      })
  })
}

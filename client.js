window.__ModuleLoader__.load({
  id: '@local/dsh-desktop-restart',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    let ReactDOM = null
    try {
      ReactDOM = require('react-dom')
    } catch {
      // The inline fallback keeps the menu usable if createPortal is unavailable.
    }

    const NS = 'dshDesktopRestart'
    const ROUTE = 'dsh-desktop-restart'
    const RESTART_HEADER = 'x-dsh-desktop-restart'
    const RESTART_TIMEOUT_MS = 35000
    const PREPARE_TIMEOUT_MS = 8000
    const PROBE_TIMEOUT_MS = 1200
    const POLL_TIMEOUT_MS = 1500
    const POLL_INTERVAL_MS = 350
    const PROFILE_REFRESH_MS = 15000
    const FOCUSABLE_SELECTOR = 'button:not(:disabled), summary, [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    const DEFAULT_CONTACT_URL = 'https://trtgsjkv6r.feishu.cn/share/base/form/shrcnlCoGElW7MQznGy9r3YYXcg?hide_uid=1&hide_device_info=1&hide_harness_version=1'

    const zh = {
      menu: '账号菜单',
      more: '更多',
      signedIn: '已登录 DeepSeek',
      settings: '设置',
      contactUs: '意见反馈',
      restart: '重启',
      signIn: '登录',
      signOut: '退出登录',
      cancel: '取消',
      close: '关闭',
      confirm: '确认',
      retry: '重试',
      restartTitle: '重启 Harness？',
      restartBody: '重启会中断当前正在运行的对话、任务和工具，并重新启动 DeepSeek Harness。确定现在重启吗？',
      restartPreparingTitle: '正在准备重启…',
      restartPreparingBody: '正在请求 DeepSeek Harness 退出，请不要重复操作。',
      restartingTitle: '正在重启 Harness…',
      restartingBody: '请稍候，DeepSeek Harness 将自动重新启动。',
      restartFailedTitle: '重启失败',
      restartErrorHint: '可以直接点击“重试”；仍无法重启时，请手动重新打开 DeepSeek Harness。',
      errorUnsupported: '当前环境不支持从插件重启 DeepSeek Harness。',
      errorLaunch: '无法启动重启程序，请直接重试。',
      errorExit: '无法退出 DeepSeek Harness，请直接重试。',
      errorTimeout: '等待重启超时。请稍后重试，或手动重新打开 DeepSeek Harness。',
      errorNetwork: '无法连接重启服务，请稍后重试。',
      errorNotRestarting: '重启未成功启动，请重试。',
      errorHttp: '重启服务暂时不可用，请直接重试。',
      errorGeneric: '重启未完成，请直接重试。',
      technicalDetailsLabel: '查看技术细节',
      signOutTitle: '退出登录',
      signOutUnknownDescription: '暂时无法确认任务状态。退出登录可能会中断使用此账号的任务，是否继续？',
      signOutRunningDescription: '当前有进程正在执行中，点击“退出登录”，将会打断进程，是否即刻退出登录？',
      signOutDescription: '退出登录不会丢失任何数据，你仍可以登录此账号。',
      signOutFailed: '操作未完成，请重试。',
    }

    const en = {
      menu: 'Account menu',
      more: 'More',
      signedIn: 'Signed in to DeepSeek',
      settings: 'Settings',
      contactUs: 'Feedback',
      restart: 'Restart',
      signIn: 'Sign in',
      signOut: 'Sign out',
      cancel: 'Cancel',
      close: 'Close',
      confirm: 'Confirm',
      retry: 'Retry',
      restartTitle: 'Restart Harness?',
      restartBody: 'Restarting interrupts running chats, tasks, and tools, and relaunches DeepSeek Harness. Restart now?',
      restartPreparingTitle: 'Preparing to restart…',
      restartPreparingBody: 'Asking DeepSeek Harness to exit. Please do not repeat the action.',
      restartingTitle: 'Restarting Harness…',
      restartingBody: 'Please wait while DeepSeek Harness restarts automatically.',
      restartFailedTitle: 'Restart failed',
      restartErrorHint: 'Choose Retry; if restart still fails, reopen DeepSeek Harness manually.',
      errorUnsupported: 'This environment does not support restarting DeepSeek Harness from a plugin.',
      errorLaunch: 'Could not start the restart helper. Choose Retry.',
      errorExit: 'Could not exit DeepSeek Harness. Choose Retry.',
      errorTimeout: 'Timed out waiting for the restart. Try again later or reopen DeepSeek Harness manually.',
      errorNetwork: 'Could not reach the restart service. Try again later.',
      errorNotRestarting: 'The restart did not start. Try again.',
      errorHttp: 'The restart service is temporarily unavailable. Choose Retry.',
      errorGeneric: 'Restart did not complete. Choose Retry.',
      technicalDetailsLabel: 'Show technical details',
      signOutTitle: 'Sign out',
      signOutUnknownDescription: 'Could not check running tasks. Signing out may interrupt tasks using this account. Sign out now?',
      signOutRunningDescription: 'Tasks are currently running. Signing out will interrupt them. Sign out now?',
      signOutDescription: 'Signing out will not delete any data. You can sign in to this account again.',
      signOutFailed: 'Could not complete the operation. Try again.',
    }

    const CSS = `
.ddr-account,
.ddr-account *,
.ddr-menu,
.ddr-menu *,
.ddr-modal-root,
.ddr-modal-root * {
  box-sizing: border-box;
}
.ddr-account {
  flex: 1;
  min-width: 0;
}
.ddr-account[data-inset="true"] {
  margin-inline: 2px;
}
.ddr-trigger {
  user-select: none;
  display: flex;
  align-items: center;
  width: 100%;
  height: 44px;
  gap: 8px;
  padding: 6px calc(var(--dsh-sidebar-row-padding) - var(--dsh-sidebar-paint-inset));
  border: 0;
  border-inline: var(--dsh-sidebar-paint-inset) solid transparent;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  background-clip: padding-box;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}
.ddr-trigger[data-signed-out="false"]:not([data-collapsed="true"]) {
  padding: 6px;
  border-inline: 0;
  background-clip: border-box;
}
.ddr-trigger[data-collapsed="true"] {
  width: 36px;
  height: 36px;
  justify-content: center;
  gap: 0;
  padding: 0;
  border-inline: 0;
  background-clip: border-box;
}
.ddr-trigger[data-signed-out="true"]:not([data-collapsed="true"]) {
  height: 32px;
  padding: 6px calc(var(--dsh-sidebar-row-padding) - var(--dsh-sidebar-paint-inset));
  line-height: 20px;
}
@media (hover: hover) {
  .ddr-trigger:hover,
  .ddr-trigger[aria-expanded="true"] {
    background-color: var(--dsw-alias-interactive-bg-hover);
  }
}
.ddr-trigger:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.ddr-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-bg-skeleton);
  color: var(--dsw-alias-label-secondary);
  overflow: hidden;
}
.ddr-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.ddr-trigger-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Account popup: same compact surface and row rhythm as the shipped menu. */
.ddr-menu {
  position: fixed;
  z-index: 1100;
  min-width: min(148px, calc(100vw - 24px));
  max-width: min(360px, calc(100vw - 24px));
  width: max-content;
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  border: 0;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-2));
  backdrop-filter: var(--dsw-menu-backdrop-filter);
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  transform-origin: left bottom;
  animation: ddr-menu-in 140ms ease-out;
}
.ddr-menu[data-signed-out="true"] {
  min-width: 124px;
  padding: 4px;
}
.ddr-menu-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 34px;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  text-align: left;
  transition: background-color 110ms ease-out;
}
.ddr-menu[data-signed-out="true"] .ddr-menu-item {
  min-height: 40px;
  gap: 8px;
  padding: 8px 10px;
  font-size: 14px;
  line-height: 22px;
}
.ddr-menu-item[aria-disabled="true"] {
  opacity: 0.4;
  cursor: not-allowed;
}
@media (hover: hover) {
  .ddr-menu-item:hover:not([aria-disabled="true"]) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.ddr-menu-item:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover);
  outline: none;
}
.ddr-menu-item:active:not([aria-disabled="true"]) {
  background: var(--dsw-alias-interactive-bg-active);
}
.ddr-menu-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
}
.ddr-menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ddr-menu-shortcut {
  margin-inline-start: auto;
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}
.ddr-menu-divider {
  height: 1px;
  margin: 4px 6px;
  background: var(--dsw-alias-border-l1);
}

/* Restart is the primary task of this popup, so it gets a quiet brand tint
   without changing row height, icon alignment, or the shared hover language. */
.ddr-menu-item--restart {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent);
  font-weight: 500;
}
.ddr-menu-item--restart .ddr-menu-icon {
  color: var(--dsw-alias-brand-primary);
}
@media (hover: hover) {
  .ddr-menu-item--restart:hover:not([aria-disabled="true"]) {
    background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent);
  }
}
.ddr-menu-item--restart:focus-visible {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);
}

/* Dialog: the shipped 380px card, with an optional icon tile and body callout. */
.ddr-modal-root {
  pointer-events: auto;
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}
.ddr-modal-mask {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--dsw-alias-bg-mask-1);
  backdrop-filter: var(--dsw-mask-blur);
  -webkit-backdrop-filter: var(--dsw-mask-blur);
  animation: ddr-fade-in 150ms ease-out;
}
.ddr-dialog {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(380px, 100%);
  max-height: 100%;
  overflow: auto;
  padding: 0 0 24px;
  border: 0;
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent);
  font: inherit;
  text-align: left;
  animation: ddr-dialog-in 160ms ease-out;
}
.ddr-dialog:focus {
  outline: none;
}
.ddr-dialog-content {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}
.ddr-dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 22px 24px 12px;
}
.ddr-dialog-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.ddr-dialog-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
}
.ddr-dialog-icon[data-tone="brand"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.ddr-dialog-icon[data-tone="danger"] {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.ddr-dialog-title {
  margin: 0;
  font-size: 16px;
  line-height: 24px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.ddr-dialog-close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 6px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
@media (hover: hover) {
  .ddr-dialog-close:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.ddr-dialog-close:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.ddr-dialog-close:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.ddr-dialog-description {
  margin: 0;
  padding: 0 24px;
  font-size: 14px;
  line-height: 22px;
  font-weight: 400;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.ddr-dialog-hint {
  margin: 0;
  padding: 0 24px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
.ddr-dialog-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
  padding: 0 24px;
}
.ddr-callout {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0 24px;
  padding: 12px 14px;
  border-radius: var(--dsw-radius-md);
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
}
.ddr-callout[data-tone="warning"] {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, transparent);
}
.ddr-callout[data-tone="brand"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent);
}
.ddr-callout-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
  color: var(--dsw-alias-state-warn-primary);
}
.ddr-callout-text {
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.ddr-callout--status .ddr-callout-text {
  color: var(--dsw-alias-label-primary);
}
.ddr-tech-details {
  margin: 0 24px;
  padding: 0;
  border-radius: var(--dsw-radius-sm);
  color: var(--dsw-alias-label-secondary);
}
.ddr-tech-details-toggle {
  width: fit-content;
  padding: 2px 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  list-style-position: inside;
}
.ddr-tech-details-toggle:hover {
  color: var(--dsw-alias-label-primary);
}
.ddr-tech-details-toggle:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
  border-radius: 4px;
}
.ddr-tech-details-body {
  max-height: 96px;
  margin: 8px 0 0;
  padding: 10px 12px;
  overflow: auto;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font: 12px/18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}
.ddr-dialog-error {
  margin: 0;
  padding: 0 24px;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-state-error-primary);
  overflow-wrap: anywhere;
}
.ddr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 72px;
  height: 36px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 22px;
  cursor: pointer;
  transition: background-color 110ms ease-out, opacity 110ms ease-out;
}
.ddr-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.ddr-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.ddr-btn-primary {
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
}
@media (hover: hover) {
  .ddr-btn-primary:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover);
  }
}
.ddr-btn-outline {
  padding: 0 14px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsw-alias-border-l3);
}
@media (hover: hover) {
  .ddr-btn-outline:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.ddr-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  flex: none;
  margin-top: 3px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  color: var(--dsw-alias-brand-primary);
  animation: ddr-spin 0.8s linear infinite;
}
.ddr-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@keyframes ddr-menu-in {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes ddr-dialog-in {
  from { opacity: 0; transform: translateY(6px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes ddr-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes ddr-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .ddr-menu,
  .ddr-dialog,
  .ddr-modal-mask,
  .ddr-spinner {
    animation: none;
  }
  .ddr-menu-item,
  .ddr-btn {
    transition: none;
  }
}
`

    function isDesktopClient() {
      return typeof window !== 'undefined'
        && window.location?.protocol === 'dsh-app:'
        && window.location?.hostname === 'app'
        && typeof globalThis.dshDesktop?.deviceInfo === 'function'
    }

    function endpoint() {
      return new URL(ROUTE, document.baseURI).href
    }

    function focusElement(element) {
      if (!element || typeof element.focus !== 'function') return
      try { element.focus({ preventScroll: true }) } catch { element.focus() }
    }

    function getFocusable(container) {
      if (!container) return []
      return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR))
        .filter(element => element.getClientRects().length > 0)
    }

    function delay(ms, signal) {
      return new Promise((resolve) => {
        if (signal?.aborted) {
          resolve()
          return
        }
        let timer
        const finish = () => {
          clearTimeout(timer)
          signal?.removeEventListener('abort', finish)
          resolve()
        }
        timer = setTimeout(finish, ms)
        signal?.addEventListener('abort', finish, { once: true })
      })
    }

    function readJson(response) {
      return response.json().catch(() => null)
    }

    async function requestWithTimeout(url, options, timeoutMs, signal) {
      const timeoutSignal = AbortSignal.timeout(timeoutMs)
      const combined = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal
      return fetch(url, { ...options, signal: combined })
    }

    function errorText(t, error) {
      switch (error?.code) {
        case 'unsupported': return t('errorUnsupported')
        case 'launch-failed': return t('errorLaunch')
        case 'exit-failed': return t('errorExit')
        case 'poll-timeout': return t('errorTimeout')
        case 'network': return t('errorNetwork')
        case 'not-restarting': return t('errorNotRestarting')
        case 'http': return t('errorHttp')
        default: return t('errorGeneric')
      }
    }

    function buildContactUrl(config, context) {
      const url = new URL(config.contactFormUrl || DEFAULT_CONTACT_URL)
      const ratio = Number.isFinite(context.pixelRatio) ? context.pixelRatio : 1
      const width = Math.round(context.width * ratio)
      const height = Math.round(context.height * ratio)
      const deviceInfo = [context.deviceInfo]
      if (width > 0 && height > 0) deviceInfo.push(`screen_resolution=${width}x${height}`)
      const fields = {
        uid: context.uid,
        source: config.contactSource || '',
        harness_version: context.version,
        device_info: deviceInfo.filter(Boolean).join('; '),
      }
      for (const [name, value] of Object.entries(fields)) {
        url.searchParams.set(`hide_${name}`, '1')
        url.searchParams.delete(`prefill_${name}`)
        if (value) url.searchParams.set(`prefill_${name}`, value)
      }
      for (const name of ['os_version', 'device_brand', 'app_locale', 'screen_resolution', 'app_version', 'device_model']) {
        url.searchParams.delete(`prefill_${name}`)
        url.searchParams.delete(`hide_${name}`)
      }
      return url.href
    }

    /** One cached, reconnect-aware account snapshot shared by the launcher and dialogs. */
    function createAccountStore(ctx) {
      const listeners = new Set()
      let disposed = false
      let generation = 0
      let inFlight = null
      let lastProfileAt = 0
      let snapshot = { signedIn: false, name: null, contact: null, avatarUrl: null, uid: null, ready: true }

      const emit = () => {
        for (const listener of [...listeners]) listener()
      }
      const signedInNow = () => ctx.accountUi.getSnapshot()?.view?.status === 'credential-stored'
      const metadata = () => ctx.accountUi.clientMetadata(ctx.locale.getSnapshot().active)

      const refreshProfile = (force = false) => {
        if (disposed || !snapshot.signedIn) return Promise.resolve()
        if (inFlight) return inFlight
        if (!force && snapshot.ready && Date.now() - lastProfileAt < PROFILE_REFRESH_MS) return Promise.resolve()
        const current = ++generation
        lastProfileAt = Date.now()
        let request
        request = (async () => {
          try {
            const result = await ctx.remote.account.getProfile(metadata())
            if (disposed || current !== generation) return
            if (result?.ok && result.value?.status === 'ready') {
              const value = result.value.value ?? {}
              const next = {
                ...snapshot,
                name: typeof value.name === 'string' && value.name !== '' ? value.name : null,
                contact: typeof value.contact === 'string' && value.contact !== '' ? value.contact : null,
                avatarUrl: typeof value.avatarUrl === 'string' && value.avatarUrl !== '' ? value.avatarUrl : null,
                uid: value.id ?? null,
                ready: true,
              }
              if (next.name !== snapshot.name || next.contact !== snapshot.contact || next.avatarUrl !== snapshot.avatarUrl
                || next.uid !== snapshot.uid || next.ready !== snapshot.ready) {
                snapshot = next
                emit()
              }
            } else if (!snapshot.ready) {
              snapshot = { ...snapshot, ready: true }
              emit()
            }
          } catch {
            if (!disposed && current === generation && !snapshot.ready) {
              snapshot = { ...snapshot, ready: true }
              emit()
            }
          } finally {
            if (inFlight === request) inFlight = null
          }
        })()
        inFlight = request
        return request
      }

      const sync = (reset) => {
        const signedIn = signedInNow()
        if (reset || signedIn !== snapshot.signedIn) {
          generation += 1
          inFlight = null
          lastProfileAt = 0
          snapshot = { signedIn, name: null, contact: null, avatarUrl: null, uid: null, ready: !signedIn }
          emit()
        }
        if (signedIn) void refreshProfile(true)
      }

      const off = ctx.on('account-ui/change', (_state, reset) => { sync(Boolean(reset)) })
      sync(true)
      return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        refreshProfile,
        metadata,
        dispose() {
          disposed = true
          generation += 1
          off?.()
          listeners.clear()
        },
      }
    }

    function createIcons() {
      const svg = (size, children, extra = {}) => h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false, ...extra,
      }, children)
      return {
        more: (size = 16) => svg(size, [
          h('circle', { key: 'a', cx: 3.2, cy: 8, r: 1, fill: 'currentColor', stroke: 'none' }),
          h('circle', { key: 'b', cx: 8, cy: 8, r: 1, fill: 'currentColor', stroke: 'none' }),
          h('circle', { key: 'c', cx: 12.8, cy: 8, r: 1, fill: 'currentColor', stroke: 'none' }),
        ]),
        user: (size = 16) => svg(size, [
          h('circle', { key: 'head', cx: 8, cy: 5.3, r: 2.5 }),
          h('path', { key: 'body', d: 'M3.2 13.4c.5-2.5 2.3-4 4.8-4s4.3 1.5 4.8 4' }),
        ]),
        settings: (size = 14) => svg(size, [
          h('circle', { key: 'ring', cx: 8, cy: 8, r: 2.1 }),
          h('path', { key: 'spokes', d: 'M8 1.4v1.9M8 12.7v1.9M1.4 8h1.9M12.7 8h1.9M3.34 3.34l1.35 1.35M11.31 11.31l1.35 1.35M12.66 3.34l-1.35 1.35M4.69 11.31l-1.35 1.35' }),
        ]),
        feedback: (size = 14) => svg(size, [
          h('path', { key: 'a', d: 'M14 2.2 1.6 6.8l4.3 1.9L12.3 4 7.7 9.8l1.8 4.1L14 2.2Z' }),
        ]),
        logout: (size = 14) => svg(size, [
          h('path', { key: 'door', d: 'M6.4 2H3.2v12h3.2' }),
          h('path', { key: 'arrow', d: 'M6.6 8h7M10.8 5l3 3-3 3' }),
        ]),
        restart: (size = 14, strokeWidth = 1.25) => svg(size, [
          h('path', { key: 'arc', d: 'M13 6.4A5.5 5.5 0 1 0 13.3 9' }),
          h('path', { key: 'tip', d: 'M13.2 2.5v4h-4' }),
        ], { strokeWidth }),
        alert: (size = 16, strokeWidth = 1.35) => svg(size, [
          h('path', { key: 'triangle', d: 'M8 2.1 14.3 13H1.7L8 2.1Z' }),
          h('path', { key: 'bang', d: 'M8 6.1v3.3' }),
          h('circle', { key: 'dot', cx: 8, cy: 11.2, r: 0.65, fill: 'currentColor', stroke: 'none' }),
        ], { strokeWidth }),
        close: (size = 14) => svg(size, [
          h('path', { key: 'a', d: 'M3.3 3.3l9.4 9.4M12.7 3.3l-9.4 9.4' }),
        ]),
      }
    }

    const Icons = createIcons()

    function Avatar({ account, fallbackSize = 16 }) {
      const [failedUrl, setFailedUrl] = React.useState(null)
      if (account.avatarUrl && account.avatarUrl !== failedUrl) {
        return h('span', { className: 'ddr-avatar' },
          h('img', {
            src: account.avatarUrl,
            alt: '',
            referrerPolicy: 'no-referrer',
            onError: () => { setFailedUrl(account.avatarUrl) },
          }))
      }
      return Icons.user(fallbackSize)
    }

    function Dialog({
      title, description, descriptionVariant = 'plain', descriptionAlert = false,
      tone = 'neutral', icon = null, onClose, dismissible, initialFocusRef,
      children, actions, t, role = 'dialog', busy = false,
    }) {
      const id = React.useId()
      const titleId = `${id}-title`
      const descId = `${id}-desc`
      const dialogRef = React.useRef(null)
      const closeRef = React.useRef(null)
      const onCloseRef = React.useRef(onClose)
      const dismissibleRef = React.useRef(dismissible)
      onCloseRef.current = onClose
      dismissibleRef.current = dismissible

      React.useEffect(() => {
        const previous = document.activeElement
        focusElement(initialFocusRef?.current ?? closeRef.current ?? dialogRef.current)
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            if (dismissibleRef.current) onCloseRef.current()
            return
          }
          if (event.key !== 'Tab') return
          const focusable = getFocusable(dialogRef.current)
          if (focusable.length === 0) {
            event.preventDefault()
            focusElement(dialogRef.current)
            return
          }
          const index = focusable.indexOf(document.activeElement)
          if (event.shiftKey && index <= 0) {
            event.preventDefault()
            focusElement(focusable[focusable.length - 1])
          } else if (!event.shiftKey && (index === -1 || index === focusable.length - 1)) {
            event.preventDefault()
            focusElement(focusable[0])
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous && previous.isConnected) focusElement(previous)
        }
      }, [])

      // State changes inside one mounted dialog (confirm -> preparing -> error)
      // must keep focus inside the modal. Never return focus to the page behind
      // the mask merely because the preferred button or close control changed.
      React.useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        const active = document.activeElement
        const focusable = getFocusable(dialog)
        if (active && dialog.contains(active) && !active.disabled && focusable.includes(active)) return
        const preferred = initialFocusRef?.current && !initialFocusRef.current.disabled
          ? initialFocusRef.current
          : (focusable[0] ?? dialog)
        focusElement(preferred)
      }, [dismissible, initialFocusRef, descriptionVariant, tone, busy])

      let descriptionNode = null
      if (description) {
        if (descriptionVariant === 'warning') {
          descriptionNode = h('div', { className: 'ddr-callout', 'data-tone': 'warning' },
            h('span', { className: 'ddr-callout-icon', 'aria-hidden': true }, Icons.alert(16)),
            h('p', { id: descId, className: 'ddr-callout-text' }, description))
        } else if (descriptionVariant === 'status') {
          descriptionNode = h('div', {
            className: 'ddr-callout ddr-callout--status',
            'data-tone': 'brand',
            role: 'status',
            'aria-live': 'polite',
          },
          h('span', { className: 'ddr-spinner', 'aria-hidden': true }),
          h('p', { id: descId, className: 'ddr-callout-text' }, description))
        } else {
          descriptionNode = h('p', {
            id: descId,
            className: 'ddr-dialog-description',
            role: descriptionAlert ? 'alert' : undefined,
          }, description)
        }
      }

      const content = h('div', {
        className: 'ddr-modal-root',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget && dismissible) onClose()
        },
      },
      h('div', { className: 'ddr-modal-mask', 'aria-hidden': true }),
      h('div', {
        ref: dialogRef,
        className: 'ddr-dialog',
        role,
        'aria-modal': 'true',
        'aria-busy': busy ? 'true' : undefined,
        'aria-labelledby': titleId,
        'aria-describedby': description ? descId : undefined,
        tabIndex: -1,
      },
      h('div', { className: 'ddr-dialog-content' },
        h('div', { className: 'ddr-dialog-header' },
          h('div', { className: 'ddr-dialog-heading' },
            icon ? h('span', {
              className: 'ddr-dialog-icon',
              'data-tone': tone,
              'aria-hidden': true,
            }, icon) : null,
            h('h2', { id: titleId, className: 'ddr-dialog-title' }, title)),
          h('button', {
            ref: closeRef,
            type: 'button',
            className: 'ddr-dialog-close',
            'aria-label': t('close'),
            disabled: !dismissible,
            onClick: onClose,
          }, Icons.close(14))),
        descriptionNode,
        children),
      actions ? h('div', { className: 'ddr-dialog-actions' }, actions) : null))

      if (ReactDOM && typeof ReactDOM.createPortal === 'function') {
        return ReactDOM.createPortal(content, document.body)
      }
      return content
    }

    function SignOutDialog({ impact, onClose, signOut, t }) {
      const [busy, setBusy] = React.useState(false)
      const [failed, setFailed] = React.useState(false)
      const cancelRef = React.useRef(null)
      const close = React.useCallback(() => { if (!busy) onClose() }, [busy, onClose])
      const confirm = React.useCallback(async () => {
        if (busy) return
        setBusy(true)
        setFailed(false)
        try {
          await signOut()
          onClose()
        } catch {
          setFailed(true)
        } finally {
          setBusy(false)
        }
      }, [busy, onClose, signOut])
      const description = impact === 'unknown'
        ? t('signOutUnknownDescription')
        : impact ? t('signOutRunningDescription') : t('signOutDescription')
      return h(Dialog, {
        title: t('signOutTitle'),
        description,
        onClose: close,
        dismissible: !busy,
        busy,
        initialFocusRef: cancelRef,
        t,
        children: failed ? h('p', { className: 'ddr-dialog-error', role: 'alert' }, t('signOutFailed')) : null,
        actions: h(React.Fragment, null,
          h('button', { ref: cancelRef, type: 'button', className: 'ddr-btn ddr-btn-outline', disabled: busy, onClick: close }, t('cancel')),
          h('button', { type: 'button', className: 'ddr-btn ddr-btn-primary', disabled: busy, onClick: () => { void confirm() } }, t('signOut'))),
      })
    }

    /**
     * Owns the restart single-flight state and every in-flight request. Aborts
     * pending requests/timers on close or unmount, and ignores stale attempts.
     */
    function useRestartController() {
      const [state, setState] = React.useState({ open: false, phase: 'idle', error: null })
      const stateRef = React.useRef(state)
      stateRef.current = state
      const attemptRef = React.useRef(0)
      const inFlightRef = React.useRef(false)
      const phaseRef = React.useRef('idle')
      const abortRef = React.useRef(null)
      const mountedRef = React.useRef(true)

      React.useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
          attemptRef.current += 1
          abortRef.current?.abort()
        }
      }, [])

      const fail = (attempt, code, detail) => {
        if (!mountedRef.current || attempt !== attemptRef.current) return
        inFlightRef.current = false
        phaseRef.current = 'error'
        setState({ open: true, phase: 'error', error: { code, detail } })
      }

      const beginPolling = (attempt, url, signal) => {
        if (!mountedRef.current || attempt !== attemptRef.current) return
        phaseRef.current = 'restarting'
        setState(previous => ({ ...previous, open: true, phase: 'restarting', error: null }))
        void waitForRestart(attempt, url, signal)
      }

      const waitForRestart = async (attempt, url, signal) => {
        const deadline = Date.now() + RESTART_TIMEOUT_MS
        while (mountedRef.current && attempt === attemptRef.current && !signal.aborted && Date.now() < deadline) {
          await delay(POLL_INTERVAL_MS, signal)
          if (!mountedRef.current || attempt !== attemptRef.current || signal.aborted) return
          let response
          try {
            response = await requestWithTimeout(url, {
              method: 'GET',
              headers: { accept: 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
            }, POLL_TIMEOUT_MS, signal)
          } catch {
            continue
          }
          if (!mountedRef.current || attempt !== attemptRef.current || signal.aborted) return
          if (response.status === 401 || response.status === 403) {
            fail(attempt, 'http', `HTTP ${response.status}`)
            return
          }
          if (response.status === 501) {
            fail(attempt, 'unsupported')
            return
          }
          if (!response.ok) continue
          const payload = await readJson(response)
          if (!payload) continue
          if (payload.error) {
            fail(attempt, payload.errorCode ?? 'exit-failed', payload.error)
            return
          }
          if (payload.restarting === true) continue
          fail(attempt, 'not-restarting')
          return
        }
        if (mountedRef.current && attempt === attemptRef.current && !signal.aborted) fail(attempt, 'poll-timeout')
      }

      const executeAttempt = async (attempt, url, signal) => {
        let response
        try {
          response = await requestWithTimeout(url, {
            method: 'POST',
            headers: {
              accept: 'application/json',
              'content-type': 'application/json',
              [RESTART_HEADER]: '1',
            },
            body: '{}',
            credentials: 'same-origin',
            cache: 'no-store',
          }, PREPARE_TIMEOUT_MS, signal)
        } catch (error) {
          if (!mountedRef.current || attempt !== attemptRef.current || signal.aborted) return
          if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
            fail(attempt, 'network')
            return
          }
          // The response may have been cut off while the app was already
          // closing. Probe the Host before deciding that nothing happened.
          let status = null
          try {
            const probe = await requestWithTimeout(url, {
              method: 'GET',
              headers: { accept: 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
            }, PROBE_TIMEOUT_MS, signal)
            status = await readJson(probe)
          } catch { /* connection refused while restarting */ }
          if (!mountedRef.current || attempt !== attemptRef.current || signal.aborted) return
          if (status?.error) {
            fail(attempt, status.errorCode ?? 'exit-failed', status.error)
          } else if (status?.restarting === true) {
            beginPolling(attempt, url, signal)
          } else if (status !== null) {
            fail(attempt, 'not-restarting')
          } else {
            // The Host is already unreachable; keep waiting for the desktop
            // window to disappear and the relaunched app to replace it.
            beginPolling(attempt, url, signal)
          }
          return
        }
        const payload = await readJson(response)
        if (!mountedRef.current || attempt !== attemptRef.current || signal.aborted) return
        if (response.status === 202 && payload?.ok) {
          beginPolling(attempt, url, signal)
          return
        }
        fail(attempt, payload?.errorCode ?? (response.status === 501 ? 'unsupported' : 'http'), payload?.error ?? `HTTP ${response.status}`)
      }

      const beginAttempt = () => {
        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller
        const attempt = ++attemptRef.current
        inFlightRef.current = true
        phaseRef.current = 'starting'
        setState({ open: true, phase: 'starting', error: null })
        const url = endpoint()
        void executeAttempt(attempt, url, controller.signal)
      }

      const openConfirm = () => {
        abortRef.current?.abort()
        attemptRef.current += 1
        inFlightRef.current = false
        phaseRef.current = 'confirm'
        setState({ open: true, phase: 'confirm', error: null })
      }

      const confirm = () => {
        if (inFlightRef.current || phaseRef.current === 'starting' || phaseRef.current === 'restarting') return
        beginAttempt()
      }

      const retry = () => {
        if (inFlightRef.current) return
        beginAttempt()
      }

      const close = () => {
        const phase = stateRef.current.phase
        if (phase !== 'confirm' && phase !== 'error') return
        attemptRef.current += 1
        abortRef.current?.abort()
        abortRef.current = null
        inFlightRef.current = false
        phaseRef.current = 'idle'
        setState({ open: false, phase: 'idle', error: null })
      }

      return { ...state, openConfirm, close, confirm, retry }
    }

    function DesktopAccountMenu({
      wide, settingsShortcut, openSettings, openOnboarding, t,
      account, refreshProfile, openAccountSignIn, contactUs, hasRunningAccountTasks, signOutAccount,
    }) {
      const state = React.useSyncExternalStore(account.subscribe, account.getSnapshot, account.getSnapshot)
      const [open, setOpen] = React.useState(false)
      const [menuPosition, setMenuPosition] = React.useState({ left: 12, bottom: 12 })
      const [signOutImpact, setSignOutImpact] = React.useState(undefined)
      const [signOutChecking, setSignOutChecking] = React.useState(false)
      const triggerRef = React.useRef(null)
      const menuRef = React.useRef(null)
      const cancelRef = React.useRef(null)
      const closeRef = React.useRef(null)
      const mounted = React.useRef(true)
      const restart = useRestartController()
      const signedIn = state.signedIn
      const label = signedIn ? (state.ready ? (state.name || state.contact || t('signedIn')) : '') : t('more')

      React.useEffect(() => {
        mounted.current = true
        return () => { mounted.current = false }
      }, [])

      const updateMenuPosition = React.useCallback(() => {
        const trigger = triggerRef.current
        if (!trigger) return
        const rect = trigger.getBoundingClientRect()
        const width = menuRef.current?.offsetWidth ?? (signedIn ? 176 : 144)
        const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))
        const bottom = Math.max(12, window.innerHeight - rect.top + 4)
        setMenuPosition(previous => previous.left === left && previous.bottom === bottom ? previous : { left, bottom })
      }, [signedIn])

      const closeMenu = React.useCallback((refocus = false) => {
        setOpen(false)
        if (refocus) focusElement(triggerRef.current)
      }, [])

      React.useLayoutEffect(() => {
        if (!open) return
        updateMenuPosition()
        const frame = requestAnimationFrame(() => {
          updateMenuPosition()
          const first = menuRef.current?.querySelector('button[role="menuitem"]:not([aria-disabled="true"])')
          focusElement(first)
        })
        const items = () => Array.from(menuRef.current?.querySelectorAll('button[role="menuitem"]:not([aria-disabled="true"])') ?? [])
        const onPointerDown = (event) => {
          if (triggerRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return
          closeMenu(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeMenu(true)
            return
          }
          if (event.key === 'Tab') {
            event.preventDefault()
            const trigger = triggerRef.current
            const reverse = event.shiftKey
            closeMenu(false)
            requestAnimationFrame(() => {
              const candidates = getFocusable(document)
              const index = candidates.indexOf(trigger)
              if (index < 0) {
                focusElement(trigger)
                return
              }
              focusElement(reverse ? (candidates[index - 1] ?? trigger) : (candidates[index + 1] ?? trigger))
            })
            return
          }
          if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
          const list = items()
          if (list.length === 0) return
          event.preventDefault()
          const index = list.indexOf(document.activeElement)
          let next = 0
          if (event.key === 'End') next = list.length - 1
          else if (event.key === 'ArrowDown') next = index === -1 ? 0 : (index + 1) % list.length
          else if (event.key === 'ArrowUp') next = index <= 0 ? list.length - 1 : index - 1
          focusElement(list[next])
        }
        const onResize = () => updateMenuPosition()
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('resize', onResize)
        window.addEventListener('scroll', onResize, true)
        return () => {
          cancelAnimationFrame(frame)
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          window.removeEventListener('resize', onResize)
          window.removeEventListener('scroll', onResize, true)
        }
      }, [open, closeMenu, updateMenuPosition])

      const toggleMenu = () => {
        setOpen(value => {
          const next = !value
          if (next && signedIn) void refreshProfile()
          return next
        })
      }

      const choose = (action) => {
        closeMenu(true)
        action()
      }

      const requestSignOut = async () => {
        setSignOutChecking(true)
        try {
          const impact = await hasRunningAccountTasks()
          if (mounted.current) setSignOutImpact(impact)
        } catch {
          if (mounted.current) setSignOutImpact('unknown')
        } finally {
          if (mounted.current) setSignOutChecking(false)
        }
      }

      const closeSignOut = () => { setSignOutImpact(undefined) }
      const showSignIn = () => {
        if (!openAccountSignIn()) openOnboarding('deepseek-official')
      }

      const menuItems = [
        {
          id: 'settings',
          label: t('settings'),
          icon: Icons.settings(14),
          shortcut: settingsShortcut?.keys?.join('+') ?? '',
          onSelect: () => choose(() => openSettings()),
        },
        {
          id: 'contact',
          label: t('contactUs'),
          icon: Icons.feedback(14),
          onSelect: () => choose(() => { void contactUs() }),
        },
        {
          id: 'restart',
          label: t('restart'),
          icon: Icons.restart(14),
          accent: true,
          onSelect: () => choose(restart.openConfirm),
        },
        signedIn
          ? {
              id: 'signout',
              label: t('signOut'),
              icon: Icons.logout(14),
              disabled: signOutChecking,
              separatorBefore: true,
              onSelect: () => choose(() => { void requestSignOut() }),
            }
          : {
              id: 'signin',
              label: t('signIn'),
              icon: Icons.user(14),
              separatorBefore: true,
              onSelect: () => choose(showSignIn),
            },
      ]

      let dialog = null
      if (signOutImpact !== undefined) {
        dialog = h(SignOutDialog, {
          impact: signOutImpact,
          onClose: closeSignOut,
          signOut: signOutAccount,
          t,
        })
      } else if (restart.open) {
        const busy = restart.phase === 'starting' || restart.phase === 'restarting'
        const failed = restart.phase === 'error'
        let title
        let description
        let descriptionVariant = 'plain'
        let children = null
        let actions = null
        let tone = 'brand'
        let icon = Icons.restart(20, 1.5)
        let descriptionAlert = false
        let dialogRole = 'dialog'
        let initialFocusRef = null

        if (restart.phase === 'confirm') {
          title = t('restartTitle')
          description = t('restartBody')
          descriptionVariant = 'warning'
          initialFocusRef = cancelRef
          actions = h(React.Fragment, null,
            h('button', { ref: cancelRef, type: 'button', className: 'ddr-btn ddr-btn-outline', onClick: restart.close }, t('cancel')),
            h('button', { type: 'button', className: 'ddr-btn ddr-btn-primary', onClick: restart.confirm }, t('confirm')))
        } else if (restart.phase === 'starting' || restart.phase === 'restarting') {
          title = restart.phase === 'starting' ? t('restartPreparingTitle') : t('restartingTitle')
          description = restart.phase === 'starting' ? t('restartPreparingBody') : t('restartingBody')
          descriptionVariant = 'status'
        } else if (failed) {
          title = t('restartFailedTitle')
          description = errorText(t, restart.error)
          descriptionAlert = true
          tone = 'danger'
          icon = Icons.alert(20, 1.45)
          dialogRole = 'alertdialog'
          initialFocusRef = closeRef
          const rawDetail = typeof restart.error?.detail === 'string' ? restart.error.detail : ''
          const detail = rawDetail.length > 400 ? `${rawDetail.slice(0, 397)}…` : rawDetail
          children = h(React.Fragment, null,
            h('p', { className: 'ddr-dialog-hint' }, t('restartErrorHint')),
            detail ? h('details', { className: 'ddr-tech-details' },
              h('summary', { className: 'ddr-tech-details-toggle' }, t('technicalDetailsLabel')),
              h('pre', { className: 'ddr-tech-details-body' }, detail)) : null)
          actions = h(React.Fragment, null,
            h('button', { ref: closeRef, type: 'button', className: 'ddr-btn ddr-btn-outline', onClick: restart.close }, t('close')),
            h('button', { type: 'button', className: 'ddr-btn ddr-btn-primary', onClick: restart.retry }, t('retry')))
        }

        dialog = h(Dialog, {
          title,
          description,
          descriptionVariant,
          descriptionAlert,
          tone,
          icon,
          role: dialogRole,
          busy,
          onClose: restart.close,
          dismissible: !busy,
          initialFocusRef,
          t,
          children,
          actions,
        })
      }

      return h(React.Fragment, null,
        h('div', { className: 'ddr-account', 'data-inset': signedIn && wide ? 'true' : 'false' },
          h('button', {
            ref: triggerRef,
            type: 'button',
            className: 'ddr-trigger',
            'data-collapsed': wide ? 'false' : 'true',
            'data-signed-out': signedIn ? 'false' : 'true',
            'aria-label': t('menu'),
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            onClick: toggleMenu,
          },
          signedIn
            ? h('span', { className: 'ddr-avatar' }, h(Avatar, { account: state }))
            : Icons.more(14),
          wide ? h('span', { className: 'ddr-trigger-label' }, label) : null)),
        open && ReactDOM && typeof ReactDOM.createPortal === 'function'
          ? ReactDOM.createPortal(h('div', {
              ref: menuRef,
              className: 'ddr-menu',
              role: 'menu',
              'aria-label': t('menu'),
              'data-signed-out': signedIn ? 'false' : 'true',
              style: { left: `${menuPosition.left}px`, bottom: `${menuPosition.bottom}px` },
            }, menuItems.map(item => h(React.Fragment, { key: item.id },
              item.separatorBefore ? h('div', { className: 'ddr-menu-divider', role: 'separator' }) : null,
              h('button', {
                type: 'button',
                role: 'menuitem',
                className: `ddr-menu-item${item.accent ? ' ddr-menu-item--restart' : ''}`,
                tabIndex: -1,
                'aria-disabled': item.disabled ? 'true' : undefined,
                onClick: () => { if (!item.disabled) item.onSelect() },
              },
              h('span', { className: 'ddr-menu-icon', 'aria-hidden': true }, item.icon),
              h('span', { className: 'ddr-menu-label' }, item.label),
              item.shortcut ? h('span', { className: 'ddr-menu-shortcut', 'aria-hidden': true }, item.shortcut) : null)))), document.body)
          : null,
        dialog)
    }

    function openContactUs(accountStore) {
      const snapshot = accountStore.getSnapshot()
      const config = globalThis.__DSH_CONTACT_CONFIG__ ?? {
        contactFormUrl: DEFAULT_CONTACT_URL,
        contactSource: '',
      }
      const context = {
        uid: snapshot.uid ?? null,
        version: typeof process !== 'undefined' ? process.env?.DSH_CLIENT_VERSION : undefined,
        width: window.screen.width,
        height: window.screen.height,
        pixelRatio: window.devicePixelRatio,
      }
      const open = (deviceInfo) => {
        window.open(buildContactUrl(config, { ...context, deviceInfo }), '_blank', 'noopener,noreferrer')
      }
      const readDeviceInfo = globalThis.dshDesktop?.deviceInfo
      if (typeof readDeviceInfo !== 'function') {
        open(navigator.userAgent)
        return
      }
      void (async () => {
        let deviceInfo = ''
        try { deviceInfo = await readDeviceInfo() } catch { /* optional */ }
        open(deviceInfo)
      })()
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.account', 'accountUi'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-desktop-restart: locale')
        if (!isDesktopClient()) return

        // One stylesheet per plugin lifetime; ctx.effect removes it on disable,
        // uninstall, or hot replacement instead of re-creating it per render.
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.dshDesktopRestart = 'styles'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'dsh-desktop-restart: styles')

        const accountStore = createAccountStore(ctx)
        ctx.effect(() => () => { accountStore.dispose() }, 'dsh-desktop-restart: account snapshot')

        const operations = {
          account: {
            getSnapshot: accountStore.getSnapshot,
            subscribe: accountStore.subscribe,
            refreshProfile: accountStore.refreshProfile,
          },
          refreshProfile: accountStore.refreshProfile,
          openAccountSignIn() {
            const signIn = ctx.get('accountSignIn')
            if (signIn && typeof signIn.open === 'function') {
              signIn.open()
              return true
            }
            return false
          },
          async contactUs() {
            await accountStore.refreshProfile()
            openContactUs(accountStore)
          },
          async hasRunningAccountTasks() {
            const result = await ctx.remote.account.hasRunningAccountTasks()
            if (!result.ok) throw new Error('account task query failed')
            return result.value
          },
          async signOutAccount() {
            const result = await ctx.remote.account.signOut(accountStore.metadata())
            if (result.ok) return
            throw result.error
          },
        }

        ctx.slots.inject('settings.launcher', () => ctx.slots.register({
          name: 'settings.launcher',
          // The shell's launcher is a single-occupant slot. Shadowing it on
          // Desktop lets this plugin add an action inside the existing account
          // popup while keeping every existing account operation available.
          // Removing the registration restores the shipped AccountMenu.
          priority: -10,
          locale: NS,
          inject: () => operations,
        }, DesktopAccountMenu))
      },
    }
  },
})

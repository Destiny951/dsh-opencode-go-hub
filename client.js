window.__ModuleLoader__.load({
  id: 'dsh-opencode-go-hub',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useSyncExternalStore } = React
    const NS = 'opencode-go-hub'
    const API_BASE = '/opencode-go-hub'

    // ---- Locale dictionaries (both baseline languages are always registered) ----
    const en = {
      nav: 'OpenCode Go',
      'settings.title': 'OpenCode Go',
      'settings.intro': 'Manage the OpenCode Go subscription from this page: save the API key, read the live quota pool, and choose which models stay enabled. Hidden models disappear from the native model picker.',
      'actions.refresh': 'Refresh quota and models',
      'actions.refreshing': 'Refreshing…',

      'key.title': 'API key',
      'key.configured': 'Configured',
      'key.missing': 'Not configured',
      'key.inputLabel': 'OpenCode Go API key',
      'key.desc': 'The plugin saves the key in the Harness credential store under OPENCODE_GO_API_KEY, verifies it against OpenCode Go, and never returns the full value to the browser.',
      'key.placeholder': 'Paste your OpenCode Go API key (oc_sk_…)',
      'key.show': 'Show',
      'key.hide': 'Hide',
      'key.save': 'Save and verify',
      'key.saving': 'Verifying…',
      'key.replace': 'Replace key',
      'key.cancel': 'Cancel',
      'key.clear': 'Clear key',
      'key.clearConfirm': 'Clear the stored OpenCode Go key? Quota and model catalog refreshes will stop working until a new key is saved.',
      'key.clearConfirmBtn': 'Confirm clear',
      'key.saved': 'API key saved and verified. Quota and model catalog are refreshed.',
      'key.cleared': 'API key cleared.',
      'key.maskedNote': 'Stored key: {masked}',
      'key.sourceEnvironment': 'Currently supplied by the environment; saving a key here stores an override in the Harness credential store.',

      'stat.loading': 'Loading quota…',
      'stat.unavailable': 'Quota unavailable',
      'stat.needKey': 'API key not configured',
      'stat.needKeyTitle': 'Save an API key in Settings → OpenCode Go.',
      'stat.title': 'OpenCode Go used quota — 5-hour {rolling}, weekly {weekly}, monthly {monthly}. {updated}',

      'quota.section': 'Quota pool',
      'quota.rolling': '5-hour used',
      'quota.weekly': 'Weekly used',
      'quota.monthly': 'Monthly used',
      'quota.rollingInline': '5h used',
      'quota.weeklyInline': 'Weekly used',
      'quota.monthlyInline': 'Monthly used',
      'quota.reset': 'Resets {time}',
      'quota.rateLimited': 'Limit reached',
      'quota.updated': 'Updated {time}',
      'quota.stale': 'Showing the last known values. Refresh failed.',
      'quota.missing': 'Save an API key above to load the OpenCode Go quota.',

      'models.title': 'Model catalog',
      'models.subtitle': 'Checked models are kept in the plugin-managed OpenCode Go provider. Unchecking hides a model from the native picker.',
      'models.selectedCount': '{selected} of {total} enabled',
      'models.searchPlaceholder': 'Search models by name or id…',
      'models.filter.all': 'All',
      'models.filter.enabled': 'Enabled',
      'models.filter.free': 'Free',
      'models.filter.new': 'New',
      'models.selectAll': 'Select visible',
      'models.clear': 'Clear visible',
      'models.apply': 'Apply selection',
      'models.applying': 'Applying…',
      'models.synced': 'Saved',
      'models.unsaved': 'Unsaved changes',
      'models.needOne': 'Select at least one model',
      'models.locked': 'Default model {model} is locked on. To hide it, switch the default model in the native picker first.',
      'models.auxNote': 'Live models not yet in the installed pi-ai catalog use companion compatibility routes and may appear as a separate OpenCode Go group in the native picker. All of them share the same Go quota.',
      'models.empty': 'No models match this search or filter.',
      'models.needKey': 'Save and verify an API key above to load the live OpenCode Go model catalog.',
      'models.loadFailed': 'The model catalog could not be loaded.',
      'models.searchLabel': 'Search model catalog',
      'models.listLabel': 'OpenCode Go models',

      'badges.reasoning': 'Reasoning',
      'badges.image': 'Vision',
      'badges.free': 'Free',
      'badges.new': 'New',
      'badges.stale': 'Not listed',
      'badges.default': 'Default',

      'meta.context': '{value} context',
      'meta.output': '{value} output',
      'meta.price': 'In ${input} · Out ${output} / 1M',
      'meta.free': 'Free',
      'meta.monthly': '${amount} monthly allowance',

      'error.missingCredential': 'OpenCode Go API key is not configured. Save it in Settings → OpenCode Go.',
      'error.credential': 'The OpenCode Go credential {ref} could not be read.',
      'error.invalidKey': 'That API key format is not valid. Paste the full OpenCode Go API key.',
      'error.credentialUnavailable': 'The Harness credential store is not available, so the key cannot be saved.',
      'error.credentialSave': 'The API key could not be saved. Check the Harness credential store and try again.',
      'error.credentialClear': 'The API key could not be cleared. Check the Harness credential store and try again.',
      'error.configUnavailable': 'The profile configuration editor or llm-pi-ai adapter is not available, so model selection cannot be saved right now.',
      'error.catalogUnavailable': 'The live model catalog could not be loaded. Refresh and try again.',
      'error.defaultRequired': 'The current default model “{ref}” must stay enabled. Change the default model first, or keep it checked.',
      'error.invalidModel': 'The selection contains a model that is no longer available. Refresh the catalog and try again.',
      'error.emptySelection': 'Select at least one model before applying.',
      'error.upstreamAuth': 'OpenCode Go rejected the API key (HTTP 401). Check the key and try again.',
      'error.upstreamForbidden': 'OpenCode Go refused the request (HTTP 403). The key may not have an active Go subscription, or this endpoint is not entitled for it.',
      'error.upstreamRateLimit': 'OpenCode Go rate limited the request (HTTP 429). Try again shortly.',
      'error.upstreamHttp': 'OpenCode Go returned HTTP {status}.',
      'error.upstreamNetwork': 'Could not reach OpenCode Go. Check the network connection and try again.',
      'error.upstreamTimeout': 'OpenCode Go did not respond in time. Try refreshing again.',
      'error.upstreamBadResponse': 'OpenCode Go returned an unexpected response.',
      'error.network': 'Could not reach the DeepSeek Harness host. Reload the window or try again.',
      'error.badResponse': 'The Harness host returned an unreadable response.',
      'error.unknown': 'Something went wrong: {message}',
      'error.retry': 'Retry',
    }

    const zh = {
      nav: 'OpenCode Go',
      'settings.title': 'OpenCode Go',
      'settings.intro': '在这里统一管理 OpenCode Go 订阅：保存 API 密钥、查看额度工作池，并选择要启用的模型；隐藏的模型不会出现在原生模型选择器中。',
      'actions.refresh': '刷新额度与模型',
      'actions.refreshing': '刷新中…',

      'key.title': 'API 密钥',
      'key.configured': '已配置',
      'key.missing': '未配置',
      'key.inputLabel': 'OpenCode Go API 密钥',
      'key.desc': '插件会把密钥保存到 Harness 凭据库的 OPENCODE_GO_API_KEY，先向 OpenCode Go 验证有效性，完整密钥不会回传到浏览器。',
      'key.placeholder': '粘贴 OpenCode Go API 密钥（oc_sk_…）',
      'key.show': '显示',
      'key.hide': '隐藏',
      'key.save': '保存并验证',
      'key.saving': '验证中…',
      'key.replace': '更换密钥',
      'key.cancel': '取消',
      'key.clear': '清除密钥',
      'key.clearConfirm': '确认清除已保存的 OpenCode Go 密钥？清除后在新密钥保存前，额度与模型目录将无法刷新。',
      'key.clearConfirmBtn': '确认清除',
      'key.saved': 'API 密钥已保存并通过验证，额度与模型目录已刷新。',
      'key.cleared': '已清除保存的 API 密钥。',
      'key.maskedNote': '已保存密钥：{masked}',
      'key.sourceEnvironment': '当前由环境变量提供；在这里保存密钥会在 Harness 凭据库中写入覆盖值。',

      'stat.loading': '额度加载中…',
      'stat.unavailable': '额度不可用',
      'stat.needKey': '未配置密钥',
      'stat.needKeyTitle': '请在 设置 → OpenCode Go 中保存 API 密钥。',
      'stat.title': 'OpenCode Go 已用额度 — 5 小时 {rolling}，每周 {weekly}，每月 {monthly}。{updated}',

      'quota.section': '额度工作池',
      'quota.rolling': '五小时已用',
      'quota.weekly': '每周已用',
      'quota.monthly': '每月已用',
      'quota.rollingInline': '5 小时已用',
      'quota.weeklyInline': '每周已用',
      'quota.monthlyInline': '每月已用',
      'quota.reset': '{time} 重置',
      'quota.rateLimited': '已达上限',
      'quota.updated': '更新于 {time}',
      'quota.stale': '当前显示的是上次成功获取的数据，刷新失败。',
      'quota.missing': '在上方保存 API 密钥后即可显示 OpenCode Go 额度。',

      'models.title': '模型目录',
      'models.subtitle': '勾选的模型会保留在插件托管的 OpenCode Go 供应商中；取消勾选即可在原生模型选择器中隐藏。',
      'models.selectedCount': '已启用 {selected} / {total} 个模型',
      'models.searchPlaceholder': '按名称或 ID 搜索模型…',
      'models.filter.all': '全部',
      'models.filter.enabled': '已启用',
      'models.filter.free': '免费',
      'models.filter.new': '新增',
      'models.selectAll': '全选当前列表',
      'models.clear': '清空当前列表',
      'models.apply': '应用选择',
      'models.applying': '应用中…',
      'models.synced': '已保存',
      'models.unsaved': '有尚未应用的更改',
      'models.needOne': '至少保留一个模型',
      'models.locked': '当前默认模型 {model} 已锁定保留；如需隐藏，请先在原生模型选择器中切换默认模型。',
      'models.auxNote': '本机 pi-ai 目录尚未收录的新模型会通过兼容路由接入，在原生选择器中可能显示为独立的 OpenCode Go 分组；它们共用同一份 Go 额度。',
      'models.empty': '没有符合搜索或筛选条件的模型。',
      'models.needKey': '先在上方保存并验证 API 密钥，即可加载 OpenCode Go 实时模型目录。',
      'models.loadFailed': '无法加载模型目录。',
      'models.searchLabel': '搜索模型目录',
      'models.listLabel': 'OpenCode Go 模型列表',

      'badges.reasoning': '推理',
      'badges.image': '图像',
      'badges.free': '免费',
      'badges.new': '新',
      'badges.stale': '已下线',
      'badges.default': '默认',

      'meta.context': '上下文 {value}',
      'meta.output': '输出 {value}',
      'meta.price': '输入 ${input} · 输出 ${output} / 1M',
      'meta.free': '免费',
      'meta.monthly': '月额度 ${amount}',

      'error.missingCredential': '尚未配置 OpenCode Go API 密钥，请在「设置 → OpenCode Go」中保存。',
      'error.credential': '无法读取 OpenCode Go 凭据 {ref}。',
      'error.invalidKey': 'API 密钥格式无效，请粘贴完整的 OpenCode Go API 密钥。',
      'error.credentialUnavailable': '本机 Harness 凭据库不可用，无法保存密钥。',
      'error.credentialSave': '保存 API 密钥失败，请检查 Harness 凭据库后重试。',
      'error.credentialClear': '清除 API 密钥失败，请检查 Harness 凭据库后重试。',
      'error.configUnavailable': '当前配置编辑器或 llm-pi-ai 适配器不可用，暂时无法保存模型选择。',
      'error.catalogUnavailable': '无法加载最新模型目录，请刷新后重试。',
      'error.defaultRequired': '当前默认模型「{ref}」必须保持启用。请先切换默认模型，或保留它的勾选。',
      'error.invalidModel': '所选模型中包含已不可用的模型，请刷新目录后重试。',
      'error.emptySelection': '应用前至少选择一个模型。',
      'error.upstreamAuth': 'OpenCode Go 拒绝了该 API 密钥（HTTP 401），请检查后重试。',
      'error.upstreamForbidden': 'OpenCode Go 拒绝了请求（HTTP 403）：可能是该密钥没有有效的 Go 订阅，或当前端点不在权限范围内。',
      'error.upstreamRateLimit': 'OpenCode Go 触发限流（HTTP 429），请稍后再试。',
      'error.upstreamHttp': 'OpenCode Go 返回了 HTTP {status}。',
      'error.upstreamNetwork': '无法连接 OpenCode Go，请检查网络后重试。',
      'error.upstreamTimeout': 'OpenCode Go 响应超时，请稍后再次刷新。',
      'error.upstreamBadResponse': 'OpenCode Go 返回了无法解析的响应。',
      'error.network': '无法连接 DeepSeek Harness 宿主，请刷新页面或稍后重试。',
      'error.badResponse': 'Harness 宿主返回了无法读取的响应。',
      'error.unknown': '出现错误：{message}',
      'error.retry': '重试',
    }

    // ---- Response error helpers ----
    function normalizeError(error) {
      if (error && typeof error === 'object' && typeof error.code === 'string') return error
      return { code: 'NETWORK', message: error && typeof error.message === 'string' ? error.message : String(error || '') }
    }

    function errorText(t, error) {
      const e = error || { code: 'UNKNOWN', message: '' }
      switch (e.code) {
        case 'MISSING_CREDENTIAL': return t('error.missingCredential')
        case 'CREDENTIAL_ERROR': return t('error.credential', { ref: e.ref || 'OPENCODE_GO_API_KEY' })
        case 'INVALID_KEY': return t('error.invalidKey')
        case 'CREDENTIAL_STORE_UNAVAILABLE': return t('error.credentialUnavailable')
        case 'CREDENTIAL_SAVE_FAILED': return t('error.credentialSave')
        case 'CREDENTIAL_CLEAR_FAILED': return t('error.credentialClear')
        case 'CONFIG_UNAVAILABLE': return t('error.configUnavailable')
        case 'CATALOG_UNAVAILABLE': return t('error.catalogUnavailable')
        case 'DEFAULT_MODEL_REQUIRED': return t('error.defaultRequired', { ref: e.ref || '' })
        case 'INVALID_MODEL': case 'INVALID_ARGUMENT': return t('error.invalidModel')
        case 'EMPTY_SELECTION': return t('error.emptySelection')
        case 'UPSTREAM_AUTH': return t('error.upstreamAuth')
        case 'UPSTREAM_FORBIDDEN': return t('error.upstreamForbidden')
        case 'UPSTREAM_RATE_LIMIT': return t('error.upstreamRateLimit')
        case 'UPSTREAM_HTTP': return t('error.upstreamHttp', { status: e.status || '?' })
        case 'UPSTREAM_NETWORK': return t('error.upstreamNetwork')
        case 'UPSTREAM_TIMEOUT': return t('error.upstreamTimeout')
        case 'UPSTREAM_BAD_RESPONSE': return t('error.upstreamBadResponse')
        case 'NETWORK': return t('error.network')
        case 'BAD_RESPONSE': case 'INVALID_JSON': return t('error.badResponse')
        default: return t('error.unknown', { message: e.message || e.code || 'Unknown error' })
      }
    }

    // ---- Module-level store shared by the composer stat and the settings page ----
    function createStore() {
      let snapshot = {
        status: 'loading',
        data: null,
        error: null,
        refreshing: false,
        applying: false,
        keyBusy: false,
        draft: null,
        dirty: false,
        notice: null,
      }
      const listeners = new Set()
      let inflight = null
      let pollTimer = null
      let noticeTimer = null
      let visibilityBound = false

      const emit = () => {
        for (const listener of [...listeners]) {
          try { listener() } catch (error) { console.error('[opencode-go-hub] store listener failed', error) }
        }
      }
      const update = (patch) => {
        snapshot = { ...snapshot, ...patch }
        emit()
      }
      const sameSet = (left, right) => left.size === right.size && [...left].every(value => right.has(value))
      const scheduleNoticeClear = () => {
        if (noticeTimer !== null) clearTimeout(noticeTimer)
        noticeTimer = setTimeout(() => {
          noticeTimer = null
          if (snapshot.notice && snapshot.notice.tone === 'success') update({ notice: null })
        }, 4200)
      }
      const adoptData = (data, { forceDraft = false } = {}) => {
        const selected = new Set(data && data.selection ? data.selection.selectedIds : [])
        if (forceDraft || snapshot.draft === null || !snapshot.dirty) {
          snapshot = { ...snapshot, data, draft: selected, dirty: false }
        } else {
          snapshot = { ...snapshot, data }
        }
      }
      const readJson = async (response) => {
        let json
        try { json = await response.json() } catch {
          throw { code: 'BAD_RESPONSE', message: 'Harness host returned non-JSON' }
        }
        if (!response.ok || !json || json.ok !== true) {
          throw normalizeError(json && json.error ? json.error : { code: 'BAD_RESPONSE', message: `HTTP ${response.status}` })
        }
        return json
      }
      const postJson = async (path, body) => {
        let response
        try {
          response = await fetch(API_BASE + path, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify(body ?? {}),
          })
        } catch (cause) {
          throw { code: 'NETWORK', message: cause && cause.message ? cause.message : 'fetch failed' }
        }
        return readJson(response)
      }
      const load = async (force = false) => {
        if (inflight !== null && !force) return inflight
        const task = (async () => {
          const patch = force
            ? { refreshing: true, error: null }
            : (snapshot.data === null ? { status: 'loading' } : {})
          if (Object.keys(patch).length > 0) update(patch)
          try {
            let response
            try {
              response = await fetch(API_BASE + (force ? '/refresh' : '/state'), {
                method: force ? 'POST' : 'GET',
                credentials: 'same-origin',
                headers: force ? { Accept: 'application/json', 'Content-Type': 'application/json' } : { Accept: 'application/json' },
                body: force ? '{}' : undefined,
              })
            } catch (cause) {
              throw { code: 'NETWORK', message: cause && cause.message ? cause.message : 'fetch failed' }
            }
            const json = await readJson(response)
            const data = { ...json }
            delete data.ok
            adoptData(data)
            snapshot = { ...snapshot, status: 'ready', error: null, refreshing: false }
            emit()
          } catch (error) {
            snapshot = { ...snapshot, status: snapshot.data === null ? 'error' : 'ready', error: normalizeError(error), refreshing: false }
            emit()
          }
        })()
        inflight = task
        try { await task } finally { if (inflight === task) inflight = null }
        return task
      }
      const refresh = () => load(true)
      const toggle = (id, lockedId) => {
        if (snapshot.applying || snapshot.keyBusy || id === lockedId || snapshot.data === null) return
        const next = new Set(snapshot.draft || [])
        if (next.has(id)) next.delete(id)
        else next.add(id)
        const selected = new Set(snapshot.data.selection.selectedIds)
        update({ draft: next, dirty: !sameSet(next, selected), notice: null })
      }
      const toggleMany = (ids, lockedId, select) => {
        if (snapshot.applying || snapshot.keyBusy || snapshot.data === null) return
        const next = new Set(snapshot.draft || [])
        for (const id of ids) {
          if (select) next.add(id)
          else if (id !== lockedId) next.delete(id)
        }
        const selected = new Set(snapshot.data.selection.selectedIds)
        update({ draft: next, dirty: !sameSet(next, selected), notice: null })
      }
      const apply = async () => {
        if (snapshot.applying || snapshot.keyBusy || snapshot.data === null) return
        const ids = [...(snapshot.draft || [])]
        if (ids.length === 0) {
          update({ notice: { tone: 'error', error: { code: 'EMPTY_SELECTION', message: '' } } })
          return
        }
        update({ applying: true, notice: null })
        try {
          const json = await postJson('/apply', { selectedIds: ids })
          const data = { ...json }
          delete data.ok
          snapshot = { ...snapshot, data, draft: new Set(data.selection.selectedIds), dirty: false, applying: false, notice: { tone: 'success' } }
          snapshot.error = null
          emit()
          scheduleNoticeClear()
        } catch (error) {
          snapshot = { ...snapshot, applying: false, notice: { tone: 'error', error: normalizeError(error) } }
          emit()
        }
      }
      const saveKey = async (apiKey) => {
        if (snapshot.keyBusy) return { ok: false, error: { code: 'BUSY', message: 'already saving a key' } }
        update({ keyBusy: true })
        try {
          const json = await postJson('/key', { apiKey })
          const data = { ...json }
          delete data.ok
          adoptData(data)
          snapshot = { ...snapshot, data: snapshot.data, draft: snapshot.draft, dirty: snapshot.dirty, status: 'ready', error: null, keyBusy: false, notice: null }
          emit()
          return { ok: true }
        } catch (error) {
          const normalized = normalizeError(error)
          update({ keyBusy: false })
          return { ok: false, error: normalized }
        }
      }
      const clearKey = async () => {
        if (snapshot.keyBusy) return { ok: false, error: { code: 'BUSY', message: 'already saving a key' } }
        update({ keyBusy: true })
        try {
          const json = await postJson('/key/clear', {})
          const data = { ...json }
          delete data.ok
          adoptData(data)
          snapshot = { ...snapshot, data: snapshot.data, draft: snapshot.draft, dirty: snapshot.dirty, status: 'ready', error: null, keyBusy: false, notice: null }
          emit()
          return { ok: true }
        } catch (error) {
          const normalized = normalizeError(error)
          update({ keyBusy: false })
          return { ok: false, error: normalized }
        }
      }
      const onVisibility = () => {
        if (document.visibilityState === 'visible' && listeners.size > 0 && !snapshot.applying && !snapshot.refreshing && !snapshot.keyBusy) {
          void load(false)
        }
      }
      const start = () => {
        if (!visibilityBound) {
          visibilityBound = true
          document.addEventListener('visibilitychange', onVisibility)
        }
        if (pollTimer === null) {
          pollTimer = setInterval(() => {
            if (document.visibilityState === 'visible' && listeners.size > 0 && !snapshot.applying && !snapshot.refreshing && !snapshot.keyBusy) void load(false)
          }, 60_000)
        }
      }
      const stop = () => {
        if (pollTimer !== null) { clearInterval(pollTimer); pollTimer = null }
        if (visibilityBound) {
          visibilityBound = false
          document.removeEventListener('visibilitychange', onVisibility)
        }
      }
      const subscribe = (listener) => {
        listeners.add(listener)
        if (listeners.size === 1) {
          start()
          void load(false)
        }
        return () => {
          listeners.delete(listener)
          if (listeners.size === 0) {
            stop()
            if (noticeTimer !== null) { clearTimeout(noticeTimer); noticeTimer = null }
          }
        }
      }
      return {
        subscribe,
        getSnapshot: () => snapshot,
        load,
        refresh,
        toggle,
        toggleMany,
        apply,
        saveKey,
        clearKey,
      }
    }

    // ---- Formatting helpers ----
    function formatTokens(value) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—'
      if (value >= 1_000_000) {
        const n = value / 1_000_000
        return (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')) + 'M'
      }
      if (value >= 1_000) {
        const n = value / 1_000
        return (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '')) + 'K'
      }
      return String(value)
    }
    function formatPrice(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '0'
      if (value === 0) return '0'
      if (value < 0.01) return String(Number(value.toPrecision(3)))
      return String(Number(value.toFixed(4)))
    }
    function formatClock(iso) {
      if (!iso) return '—'
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return '—'
      return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(date)
    }
    function formatReset(iso) {
      if (!iso) return '—'
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return '—'
      const now = new Date()
      const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
      const options = sameDay
        ? { hour: '2-digit', minute: '2-digit' }
        : { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      return new Intl.DateTimeFormat(undefined, options).format(date)
    }
    function meterTone(meter) {
      if (!meter) return 'idle'
      if (meter.status === 'rate-limited' || meter.percent >= 100) return 'danger'
      if (meter.percent >= 75) return 'warn'
      return 'ok'
    }

    // ---- Inline SVG artwork ----
    function BrandMark({ size = 24 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('circle', { cx: 18, cy: 18, r: 15, stroke: 'var(--dsw-alias-border-l3)', strokeWidth: 2.4 }),
        h('path', { d: 'M18 3a15 15 0 0 1 12.99 7.5', stroke: 'var(--dsw-alias-state-business-primary)', strokeWidth: 2.8, strokeLinecap: 'round' }),
        h('path', { d: 'M30.99 25.5A15 15 0 0 1 18 33', stroke: 'var(--dsw-alias-state-success-primary)', strokeWidth: 2.8, strokeLinecap: 'round' }),
        h('rect', { x: 11, y: 12.5, width: 10, height: 2.6, rx: 1.3, fill: 'var(--dsw-alias-state-business-primary)' }),
        h('rect', { x: 11, y: 16.9, width: 14, height: 2.6, rx: 1.3, fill: 'var(--dsw-alias-state-success-primary)' }),
        h('rect', { x: 11, y: 21.3, width: 7, height: 2.6, rx: 1.3, fill: 'var(--dsw-alias-state-warn-primary)' }),
      )
    }
    function RefreshIcon({ size = 15, spinning = false }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, className: spinning ? 'ocg-spin' : undefined, style: { display: 'block' } },
        h('path', { d: 'M13.25 6.5A5.5 5.5 0 1 0 13.5 9', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('path', { d: 'M10.25 3.25h3.5v3.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }
    function SearchIcon({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('circle', { cx: 7, cy: 7, r: 4.5, stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', { d: 'm10.5 10.5 3 3', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
      )
    }
    function LockIcon({ size = 11 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('rect', { x: 2.5, y: 5.5, width: 7, height: 5, rx: 1.2, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('path', { d: 'M4 5.5V4a2 2 0 0 1 4 0v1.5', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
      )
    }

    // ---- Composer dock inline reading (sits beside turn/token stats) ----
    function UsageStat({ t, snap, store }) {
      const data = snap.data
      const isBusy = snap.refreshing || snap.keyBusy
      const loading = data === null && (snap.status === 'loading' || snap.status === 'idle')
      const configured = data !== null && data.credential.configured === true
      const quota = data && configured ? data.quota : null
      const refreshDisabled = isBusy || loading
      const keys = [
        ['rolling', 'quota.rollingInline'],
        ['weekly', 'quota.weeklyInline'],
        ['monthly', 'quota.monthlyInline'],
      ]
      let body = null
      let aria = null
      if (data === null) {
        const message = snap.error ? t('stat.unavailable') : t('stat.loading')
        body = h('span', { className: 'ocg-stat-message', title: snap.error ? errorText(t, snap.error) : undefined }, message)
        aria = message
      } else if (!configured) {
        body = h('span', { className: 'ocg-stat-message', title: t('stat.needKeyTitle') }, t('stat.needKey'))
        aria = t('stat.needKey')
      } else if (quota === null) {
        const message = t('stat.unavailable')
        body = h('span', { className: 'ocg-stat-message', title: data.quotaError ? errorText(t, data.quotaError) : undefined }, message)
        aria = message
      } else {
        const nodes = []
        for (let i = 0; i < keys.length; i++) {
          const [key, labelKey] = keys[i]
          const meter = quota[key]
          if (!meter) continue
          if (nodes.length > 0) nodes.push(h('span', { key: `sep-${key}`, className: 'ocg-stat-sep', 'aria-hidden': true }, '·'))
          const reset = meter.status === 'rate-limited' ? t('quota.rateLimited') : (meter.resetsAt ? t('quota.reset', { time: formatReset(meter.resetsAt) }) : '')
          const label = t(labelKey)
          nodes.push(h('span', {
            key,
            className: 'ocg-stat-seg',
            'data-tone': meterTone(meter),
            title: `${label}: ${meter.percent}%${reset ? ' · ' + reset : ''}`,
          }, h('span', { className: 'ocg-stat-label' }, label), h('span', { className: 'ocg-stat-value' }, `${meter.percent}%`)))
        }
        body = h(React.Fragment, null, nodes)
        aria = t('stat.title', {
          rolling: quota.rolling ? `${quota.rolling.percent}%` : '—',
          weekly: quota.weekly ? `${quota.weekly.percent}%` : '—',
          monthly: quota.monthly ? `${quota.monthly.percent}%` : '—',
          updated: data.quotaFetchedAt ? t('quota.updated', { time: formatClock(data.quotaFetchedAt) }) : '',
        })
      }
      return h('span', { className: 'ocg-stat', 'data-composer-stat': 'opencode-go', role: 'group', 'aria-label': aria },
        h('span', { className: 'ocg-stat-pill' },
          h('span', { className: 'ocg-stat-mark' }, h(BrandMark, { size: 14 })),
          body,
        ),
        h('button', {
          type: 'button',
          className: 'ocg-stat-refresh',
          onClick: () => { void store.refresh() },
          disabled: refreshDisabled,
          'aria-label': t('actions.refresh'),
          title: snap.refreshing ? t('actions.refreshing') : t('actions.refresh'),
        }, h(RefreshIcon, { size: 13, spinning: snap.refreshing })),
      )
    }

    // ---- Quota meters (Settings page) ----
    function QuotaRing({ meter, label, t }) {
      const percent = meter && typeof meter.percent === 'number' ? Math.max(0, Math.min(100, meter.percent)) : null
      const tone = percent === null ? 'idle' : meterTone(meter)
      const size = 58
      const radius = 18
      const circumference = 2 * Math.PI * radius
      const offset = percent === null ? circumference : circumference * (1 - percent / 100)
      const aria = percent === null ? `${label} —` : `${label} ${percent}%${meter && meter.status === 'rate-limited' ? ' — ' + t('quota.rateLimited') : ''}`
      return h('div', { className: 'ocg-meter', 'data-tone': tone },
        h('div', { className: 'ocg-ring-wrap', role: 'img', 'aria-label': aria },
          h('svg', { width: size, height: size, viewBox: '0 0 44 44', 'aria-hidden': true, style: { display: 'block' } },
            h('circle', { cx: 22, cy: 22, r: radius, fill: 'none', stroke: 'var(--dsw-alias-border-l2)', strokeWidth: 3.6 }),
            h('circle', {
              className: 'ocg-ring-progress',
              cx: 22, cy: 22, r: radius, fill: 'none', strokeWidth: 3.6, strokeLinecap: 'round',
              strokeDasharray: `${circumference} ${circumference}`,
              strokeDashoffset: offset,
              transform: 'rotate(-90 22 22)',
            }),
          ),
          h('span', { className: 'ocg-ring-value', style: { fontSize: '14px' } },
            percent === null ? '—' : String(percent),
            percent === null ? null : h('span', { className: 'ocg-ring-unit' }, '%'),
          ),
        ),
        h('div', { className: 'ocg-meter-label' }, label),
      )
    }

    function Alert({ tone = 'error', text, actionLabel, onAction, t }) {
      return h('div', { className: `ocg-alert is-${tone}`, role: tone === 'error' ? 'alert' : 'status' },
        h('span', { className: 'ocg-alert-dot', 'aria-hidden': true }),
        h('span', { className: 'ocg-alert-text' }, text),
        onAction ? h('button', { type: 'button', className: 'ocg-link-btn', onClick: onAction }, actionLabel || t('error.retry')) : null,
      )
    }

    function QuotaPanel({ t, data, snap }) {
      const configured = data.credential.configured === true
      const updated = data.quotaFetchedAt ? t('quota.updated', { time: formatClock(data.quotaFetchedAt) }) : ''
      return h('section', { className: 'ocg-quota-section', 'aria-label': t('quota.section') },
        h('div', { className: 'ocg-section-head' },
          h('div', { className: 'ocg-section-title' }, t('quota.section')),
          updated ? h('div', { className: 'ocg-section-meta' }, updated) : null,
        ),
        !configured
          ? h('div', { className: 'ocg-empty' }, t('quota.missing'))
          : h(React.Fragment, null,
            h('div', { className: 'ocg-quota-grid' },
              [['rolling', 'quota.rolling'], ['weekly', 'quota.weekly'], ['monthly', 'quota.monthly']].map(([key, labelKey]) => {
                const meter = data.quota ? data.quota[key] : null
                const tone = meterTone(meter)
                const resetText = meter && meter.resetsAt ? t('quota.reset', { time: formatReset(meter.resetsAt) }) : ''
                return h('div', { key, className: 'ocg-quota-tile', 'data-tone': tone },
                  h(QuotaRing, { meter, label: t(labelKey), t }),
                  h('div', { className: `ocg-meter-status${meter && meter.status === 'rate-limited' ? ' is-danger' : ''}` },
                    meter && meter.status === 'rate-limited' ? t('quota.rateLimited') : (resetText || '—'),
                  ),
                )
              }),
            ),
            data.quotaError
              ? h(Alert, {
                tone: data.quota ? 'warn' : 'error',
                text: (data.quota ? t('quota.stale') + ' ' : '') + errorText(t, data.quotaError),
                onAction: () => { void snap.refresh() },
                t,
              })
              : null,
          ),
      )
    }

    // ---- Settings: API key ----
    function KeyPanel({ t, data, snap, store }) {
      const cred = data.credential
      const [editing, setEditing] = useState(false)
      const [draft, setDraft] = useState('')
      const [reveal, setReveal] = useState(false)
      const [notice, setNotice] = useState(null)
      const [confirmClear, setConfirmClear] = useState(false)
      const busy = Boolean(snap.keyBusy)
      const showForm = !cred.configured || editing

      const submit = async (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        const value = draft.trim()
        if (value === '') {
          setNotice({ tone: 'error', error: { code: 'INVALID_KEY', message: '' } })
          return
        }
        const result = await store.saveKey(value)
        if (result.ok) {
          setDraft('')
          setReveal(false)
          setEditing(false)
          setConfirmClear(false)
          setNotice({ tone: 'success', key: 'key.saved' })
        } else {
          setNotice({ tone: 'error', error: result.error })
        }
      }
      const clear = async () => {
        const result = await store.clearKey()
        if (result.ok) {
          setConfirmClear(false)
          setEditing(false)
          setDraft('')
          setReveal(false)
          setNotice({ tone: 'success', key: 'key.cleared' })
        } else {
          setConfirmClear(false)
          setNotice({ tone: 'error', error: result.error })
        }
      }
      const beginReplace = () => {
        setEditing(true)
        setDraft('')
        setReveal(false)
        setConfirmClear(false)
        setNotice(null)
      }
      const cancelEdit = () => {
        if (busy) return
        setEditing(false)
        setDraft('')
        setReveal(false)
        setNotice(null)
      }

      return h('section', { className: 'ocg-key', 'aria-label': t('key.title') },
        h('div', { className: 'ocg-key-head' },
          h('div', { className: 'ocg-key-heading' },
            h('div', { className: 'ocg-section-title' }, t('key.title')),
            h('span', { className: `ocg-key-pill ${cred.configured ? 'is-ok' : 'is-missing'}` },
              h('span', { className: 'ocg-dot', 'aria-hidden': true }),
              cred.configured ? t('key.configured') : t('key.missing'),
            ),
          ),
          cred.configured && !editing
            ? h('div', { className: 'ocg-key-actions' },
              h('button', { type: 'button', className: 'ocg-btn ocg-btn-secondary ocg-btn-sm', onClick: beginReplace, disabled: busy }, t('key.replace')),
              h('button', { type: 'button', className: 'ocg-text-danger', onClick: () => { setConfirmClear(true); setNotice(null) }, disabled: busy }, t('key.clear')),
            )
            : null,
        ),
        h('p', { className: 'ocg-key-desc' }, t('key.desc')),
        showForm
          ? h('form', { className: 'ocg-key-form', onSubmit: submit, noValidate: true },
            h('label', { className: 'ocg-key-field' },
              h('span', { className: 'ocg-sr-only' }, t('key.inputLabel')),
              h('input', {
                type: reveal ? 'text' : 'password',
                className: 'ocg-key-input',
                value: draft,
                onChange: (event) => { setDraft(event.target.value); if (notice) setNotice(null) },
                placeholder: t('key.placeholder'),
                'aria-label': t('key.inputLabel'),
                autoComplete: 'off',
                autoCapitalize: 'off',
                spellCheck: false,
                disabled: busy,
              }),
              h('button', {
                type: 'button',
                className: 'ocg-key-reveal',
                onClick: () => setReveal(value => !value),
                disabled: busy,
                'aria-pressed': reveal,
              }, reveal ? t('key.hide') : t('key.show')),
            ),
            h('button', {
              type: 'submit',
              className: 'ocg-btn ocg-btn-primary',
              disabled: busy || draft.trim() === '',
            }, busy ? t('key.saving') : t('key.save')),
            cred.configured && editing
              ? h('button', { type: 'button', className: 'ocg-btn ocg-btn-secondary', onClick: cancelEdit, disabled: busy }, t('key.cancel'))
              : null,
          )
          : h('div', { className: 'ocg-key-row' },
            h('span', { className: 'ocg-key-status-text' },
              cred.masked ? t('key.maskedNote', { masked: cred.masked }) : t('key.configured'),
            ),
            cred.source === 'environment' ? h('span', { className: 'ocg-key-source' }, t('key.sourceEnvironment')) : null,
          ),
        confirmClear && cred.configured
          ? h('div', { className: 'ocg-key-confirm', role: 'alert' },
            h('span', { className: 'ocg-key-confirm-text' }, t('key.clearConfirm')),
            h('button', { type: 'button', className: 'ocg-btn ocg-btn-danger ocg-btn-sm', onClick: () => { void clear() }, disabled: busy }, t('key.clearConfirmBtn')),
            h('button', { type: 'button', className: 'ocg-btn ocg-btn-secondary ocg-btn-sm', onClick: () => setConfirmClear(false), disabled: busy }, t('key.cancel')),
          )
          : null,
        notice
          ? h(Alert, {
            tone: notice.tone === 'success' ? 'info' : 'error',
            text: notice.key ? t(notice.key) : errorText(t, notice.error),
            t,
          })
          : null,
      )
    }

    // ---- Settings: model catalog manager ----
    function Badge({ tone, children }) {
      return h('span', { className: `ocg-badge${tone ? ' is-' + tone : ''}` }, children)
    }

    function ModelRow({ model, checked, locked, onToggle, t }) {
      const badges = []
      if (locked) badges.push(h(Badge, { key: 'default', tone: 'brand' }, h(LockIcon, {}), h('span', null, t('badges.default'))))
      if (!model.known && !model.stale) badges.push(h(Badge, { key: 'new', tone: 'brand' }, t('badges.new')))
      if (model.stale) badges.push(h(Badge, { key: 'stale', tone: 'warn' }, t('badges.stale')))
      if (model.free) badges.push(h(Badge, { key: 'free', tone: 'success' }, t('badges.free')))
      if (model.reasoning) badges.push(h(Badge, { key: 'reasoning' }, t('badges.reasoning')))
      if (model.input && model.input.includes('image')) badges.push(h(Badge, { key: 'image' }, t('badges.image')))
      const meta = []
      meta.push(h('span', { key: 'ctx', className: 'ocg-meta-item' }, t('meta.context', { value: formatTokens(model.contextWindow) })))
      meta.push(h('span', { key: 'out', className: 'ocg-meta-item' }, t('meta.output', { value: formatTokens(model.maxTokens) })))
      if (model.free) {
        meta.push(h('span', { key: 'price', className: 'ocg-meta-item' }, t('meta.free')))
      } else {
        meta.push(h('span', { key: 'price', className: 'ocg-meta-item' }, t('meta.price', { input: formatPrice(model.pricing.input), output: formatPrice(model.pricing.output) })))
      }
      if (model.allowance && model.allowance.go !== null && model.allowance.go !== undefined) {
        meta.push(h('span', { key: 'allow', className: 'ocg-meta-item' }, t('meta.monthly', { amount: model.allowance.go })))
      }
      return h('label', {
        className: `ocg-model${checked ? ' is-selected' : ''}${locked ? ' is-locked' : ''}`,
        title: model.description || undefined,
        'data-disabled': locked || undefined,
        'data-model-id': model.id,
      },
        h('input', {
          type: 'checkbox',
          className: 'ocg-checkbox',
          checked,
          disabled: locked,
          onChange: () => onToggle(model.id),
          'aria-label': `${model.name} (${model.id})`,
          'aria-describedby': locked ? `ocg-lock-${model.id}` : undefined,
        }),
        h('span', { className: 'ocg-model-body' },
          h('span', { className: 'ocg-model-top' },
            h('span', { className: 'ocg-model-name' }, model.name),
            badges.length > 0 ? h('span', { className: 'ocg-badges' }, badges) : null,
          ),
          h('span', { className: 'ocg-model-id' }, model.id),
          model.description ? h('span', { className: 'ocg-model-desc' }, model.description) : null,
          h('span', { className: 'ocg-model-meta' }, meta),
          locked ? h('span', { id: `ocg-lock-${model.id}`, className: 'ocg-sr-only' }, t('models.locked', { model: model.id })) : null,
        ),
      )
    }

    function ModelManager({ t, snap, store }) {
      const [search, setSearch] = useState('')
      const [filter, setFilter] = useState('all')
      const data = snap.data
      const configured = Boolean(data && data.credential.configured === true)
      const catalog = data && Array.isArray(data.catalog) ? data.catalog : []
      const draft = snap.draft || new Set()
      const lockedId = data && data.selection ? data.selection.lockedModelId : null
      const counts = useMemo(() => ({
        enabled: catalog.filter(model => draft.has(model.id)).length,
        free: catalog.filter(model => model.free).length,
        fresh: catalog.filter(model => !model.known && !model.stale).length,
      }), [catalog, draft])
      const filtered = useMemo(() => {
        const query = search.trim().toLowerCase()
        return catalog.filter((model) => {
          if (filter === 'enabled' && !draft.has(model.id)) return false
          if (filter === 'free' && !model.free) return false
          if (filter === 'new' && (model.known || model.stale)) return false
          if (query === '') return true
          return [model.id, model.name, model.canonicalId, model.description].some(value => typeof value === 'string' && value.toLowerCase().includes(query))
        })
      }, [catalog, draft, filter, search])
      if (data === null) return null
      const hasCatalog = catalog.length > 0
      const visibleIds = filtered.map(model => model.id)
      const applyDisabled = snap.applying || !snap.dirty || draft.size === 0 || (data.config && data.config.available === false)
      const filterTabs = [
        ['all', 'models.filter.all', catalog.length],
        ['enabled', 'models.filter.enabled', counts.enabled],
        ['free', 'models.filter.free', counts.free],
        ['new', 'models.filter.new', counts.fresh],
      ]

      return h('section', { className: 'ocg-models', 'aria-label': t('models.title') },
        h('div', { className: 'ocg-section-head' },
          h('div', null,
            h('div', { className: 'ocg-section-title' }, t('models.title')),
            h('div', { className: 'ocg-section-sub' }, t('models.subtitle')),
          ),
          hasCatalog ? h('div', { className: 'ocg-count-pill', 'aria-live': 'polite' }, t('models.selectedCount', { selected: draft.size, total: catalog.length })) : null,
        ),
        !configured
          ? h('div', { className: 'ocg-empty' }, t('models.needKey'))
          : h(React.Fragment, null,
            data.catalogError
              ? h(Alert, { tone: hasCatalog ? 'warn' : 'error', text: errorText(t, data.catalogError), onAction: () => { void snap.refresh() }, t })
              : null,
            data.error && data.error.code === 'CONFIG_UNAVAILABLE'
              ? h(Alert, { tone: 'error', text: errorText(t, data.error), t })
              : null,
            hasCatalog ? h(React.Fragment, null,
              h('div', { className: 'ocg-toolbar' },
                h('label', { className: 'ocg-search' },
                  h('span', { className: 'ocg-search-icon' }, h(SearchIcon, {})),
                  h('input', {
                    type: 'search',
                    className: 'ocg-search-input',
                    value: search,
                    onChange: event => setSearch(event.target.value),
                    placeholder: t('models.searchPlaceholder'),
                    'aria-label': t('models.searchLabel'),
                    spellCheck: false,
                    autoComplete: 'off',
                  }),
                ),
                h('div', { className: 'ocg-filter-tabs', role: 'tablist', 'aria-label': t('models.title') },
                  filterTabs.map(([id, labelKey, count]) => h('button', {
                    key: id,
                    type: 'button',
                    role: 'tab',
                    'aria-selected': filter === id,
                    className: `ocg-filter-tab${filter === id ? ' is-active' : ''}`,
                    onClick: () => setFilter(id),
                  }, t(labelKey), h('span', { className: 'ocg-filter-count' }, String(count)))),
                ),
              ),
              h('div', { className: 'ocg-list-actions' },
                h('button', {
                  type: 'button', className: 'ocg-text-btn',
                  onClick: () => store.toggleMany(visibleIds, lockedId, true),
                  disabled: visibleIds.length === 0 || snap.applying || snap.keyBusy,
                }, t('models.selectAll')),
                h('span', { className: 'ocg-dot-sep', 'aria-hidden': true }),
                h('button', {
                  type: 'button', className: 'ocg-text-btn',
                  onClick: () => store.toggleMany(visibleIds, lockedId, false),
                  disabled: visibleIds.length === 0 || snap.applying || snap.keyBusy,
                }, t('models.clear')),
              ),
              lockedId
                ? h('div', { className: 'ocg-lock-note' },
                  h('span', { className: 'ocg-lock-note-icon' }, h(LockIcon, { size: 12 })),
                  h('span', null, t('models.locked', { model: lockedId })),
                )
                : null,
              filtered.length === 0
                ? h('div', { className: 'ocg-empty' }, t('models.empty'))
                : h('div', { className: 'ocg-model-list', role: 'group', 'aria-label': t('models.listLabel'), tabIndex: 0 },
                  filtered.map(model => h(ModelRow, {
                    key: model.id,
                    model,
                    checked: draft.has(model.id),
                    locked: model.id === lockedId,
                    onToggle: id => store.toggle(id, lockedId),
                    t,
                  })),
                ),
              h('div', { className: 'ocg-footnote' }, t('models.auxNote')),
              h('div', { className: 'ocg-apply-bar' },
                h('div', { className: 'ocg-apply-status', role: 'status', 'aria-live': 'polite' },
                  snap.notice && snap.notice.tone === 'success'
                    ? h('span', { className: 'ocg-status-ok' }, t('models.synced'))
                    : snap.notice && snap.notice.tone === 'error'
                      ? h('span', { className: 'ocg-status-error' }, errorText(t, snap.notice.error))
                      : snap.dirty
                        ? h('span', { className: 'ocg-status-dirty' }, t('models.unsaved'))
                        : h('span', { className: 'ocg-status-muted' }, t('models.synced')),
                ),
                draft.size === 0 ? h('span', { className: 'ocg-status-error' }, t('models.needOne')) : null,
                h('button', {
                  type: 'button',
                  className: 'ocg-btn ocg-btn-primary ocg-btn-sm',
                  disabled: applyDisabled,
                  onClick: () => { void store.apply() },
                }, snap.applying ? t('models.applying') : t('models.apply')),
              ),
            ) : (!data.catalogError ? h('div', { className: 'ocg-empty' }, t('models.loadFailed')) : null),
          ),
      )
    }

    // ---- Settings page ----
    function SettingsPage({ t, snap, store }) {
      const data = snap.data
      const loading = data === null && (snap.status === 'loading' || snap.status === 'idle')
      const fatal = data === null && snap.error && !loading
      return h('div', { className: 'ocg-settings', 'data-ocg-settings': '' },
        h('div', { className: 'ocg-settings-head' },
          h('div', null,
            h('h2', { className: 'ocg-settings-title' }, t('settings.title')),
            h('p', { className: 'ocg-settings-intro' }, t('settings.intro')),
          ),
          h('button', {
            type: 'button',
            className: 'ocg-btn ocg-btn-secondary ocg-refresh-btn',
            onClick: () => { void store.refresh() },
            disabled: snap.refreshing || snap.applying || snap.keyBusy || loading,
          }, h(RefreshIcon, { spinning: snap.refreshing }), snap.refreshing ? t('actions.refreshing') : t('actions.refresh')),
        ),
        snap.error && data ? h(Alert, { tone: 'error', text: errorText(t, snap.error), onAction: () => { void store.refresh() }, t }) : null,
        loading ? h('div', { className: 'ocg-settings-card ocg-skeleton-card' },
          h('div', { className: 'ocg-skeleton-title' }),
          h('div', { className: 'ocg-quota-grid' },
            [0, 1, 2].map(key => h('div', { key, className: 'ocg-quota-tile' }, h('div', { className: 'ocg-skeleton-ring' }), h('div', { className: 'ocg-skeleton-line' }))),
          ),
        ) : null,
        fatal ? h('div', { className: 'ocg-settings-card' },
          h(Alert, { tone: 'error', text: errorText(t, snap.error), onAction: () => { void store.refresh() }, t }),
        ) : null,
        data ? h(React.Fragment, null,
          h('section', { className: 'ocg-settings-card' }, h(KeyPanel, { t, data, snap, store })),
          h('section', { className: 'ocg-settings-card' }, h(QuotaPanel, { t, data, snap })),
          h('section', { className: 'ocg-settings-card ocg-settings-card-models' }, h(ModelManager, { t, snap, store })),
        ) : null,
      )
    }

    // ---- Styles: host tokens only so light and dark follow the application theme ----
    const CSS = `
.ocg-stat {
  display: inline-flex;
  align-items: center;
  flex: none;
  min-width: 0;
  font-family: var(--dsw-font-family);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.ocg-stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  padding: 1px 8px;
  border-radius: var(--dsw-radius-sm);
  white-space: nowrap;
  overflow: hidden;
}
.ocg-stat-mark { display: inline-flex; flex: none; }
.ocg-stat-seg { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; color: var(--dsw-alias-label-tertiary); }
.ocg-stat-label { overflow: hidden; text-overflow: ellipsis; }
.ocg-stat-value { color: var(--dsw-alias-label-secondary); font-weight: 500; }
.ocg-stat-seg[data-tone="warn"] .ocg-stat-value { color: var(--dsw-alias-state-warn-primary); }
.ocg-stat-seg[data-tone="danger"] .ocg-stat-value { color: var(--dsw-alias-state-error-primary); }
.ocg-stat-seg[data-tone="idle"] .ocg-stat-value { color: var(--dsw-alias-label-tertiary); }
.ocg-stat-sep { color: var(--dsw-alias-separator-primary); }
.ocg-stat-message { overflow: hidden; text-overflow: ellipsis; }
.ocg-stat-refresh {
  box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 24px; height: 22px; padding: 0; border: none; border-radius: var(--dsw-radius-sm);
  background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer;
}
.ocg-stat-refresh:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary); }
.ocg-stat-refresh:disabled { opacity: 0.4; cursor: default; }
.ocg-stat-refresh:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); }
@media (max-width: 760px) {
  .ocg-stat-label { display: none; }
  .ocg-stat-pill { gap: 4px; padding: 1px 4px; }
}

.ocg-quota-section { display: flex; flex-direction: column; gap: 12px; }
.ocg-section-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.ocg-section-title { font-size: 13px; line-height: 20px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.ocg-section-sub { margin-top: 2px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); max-width: 560px; }
.ocg-section-meta { font-size: 11px; line-height: 18px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; }
.ocg-quota-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.ocg-quota-tile {
  box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 12px 10px 10px; border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-1); min-width: 0;
}
.ocg-meter { display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0; --ocg-meter-color: var(--dsw-alias-state-business-primary); }
.ocg-meter[data-tone="warn"] { --ocg-meter-color: var(--dsw-alias-state-warn-primary); }
.ocg-meter[data-tone="danger"] { --ocg-meter-color: var(--dsw-alias-state-error-primary); }
.ocg-meter[data-tone="idle"] { --ocg-meter-color: var(--dsw-alias-label-tertiary); }
.ocg-ring-wrap { position: relative; display: inline-flex; align-items: center; justify-content: center; flex: none; }
.ocg-ring-wrap svg { display: block; overflow: visible; }
.ocg-ring-progress { stroke: var(--ocg-meter-color); transition: stroke-dashoffset 600ms ease, stroke 180ms ease; }
.ocg-ring-value {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -0.01em;
  color: var(--dsw-alias-label-primary); line-height: 1; pointer-events: none;
}
.ocg-ring-unit { font-size: 0.68em; font-weight: 500; color: var(--dsw-alias-label-tertiary); margin-left: 1px; }
.ocg-meter-label { font-size: 12px; line-height: 18px; font-weight: 500; color: var(--dsw-alias-label-primary); white-space: nowrap; }
.ocg-meter-status { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); text-align: center; }
.ocg-meter-status.is-danger { color: var(--dsw-alias-state-error-primary); font-weight: 500; }

.ocg-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; background: var(--dsw-alias-label-tertiary); }
.ocg-key { display: flex; flex-direction: column; gap: 10px; }
.ocg-key-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ocg-key-heading { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ocg-key-pill {
  display: inline-flex; align-items: center; gap: 5px; height: 20px; padding: 0 7px;
  border-radius: 999px; font-size: 11px; line-height: 16px; font-weight: 500; white-space: nowrap;
}
.ocg-key-pill.is-ok { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); }
.ocg-key-pill.is-ok .ocg-dot { background: var(--dsw-alias-state-success-primary); }
.ocg-key-pill.is-missing { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); }
.ocg-key-pill.is-missing .ocg-dot { background: var(--dsw-alias-state-warn-primary); }
.ocg-key-actions { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ocg-key-desc { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.ocg-key-form { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ocg-key-field { position: relative; display: flex; align-items: center; flex: 1 1 260px; min-width: 190px; }
.ocg-key-input {
  box-sizing: border-box; width: 100%; height: 34px; padding: 0 58px 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
  font: inherit; font-size: 13px; line-height: 20px; outline: none;
}
.ocg-key-input::placeholder { color: var(--dsw-alias-label-tertiary); }
.ocg-key-input:focus { border-color: var(--dsw-alias-state-business-primary); }
.ocg-key-input:disabled { opacity: 0.6; }
.ocg-key-reveal {
  position: absolute; right: 4px; top: 4px; height: 26px; padding: 0 8px; border: none;
  border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-secondary);
  font: inherit; font-size: 12px; line-height: 18px; cursor: pointer;
}
.ocg-key-reveal:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.ocg-key-reveal:disabled { opacity: 0.5; cursor: default; }
.ocg-key-row { display: flex; flex-direction: column; gap: 2px; }
.ocg-key-status-text { font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.ocg-key-source { font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.ocg-key-confirm {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 10px;
  border-radius: var(--dsw-radius-md); font-size: 12px; line-height: 18px;
  color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
}
.ocg-key-confirm-text { flex: 1 1 220px; min-width: 0; }
.ocg-text-danger {
  padding: 4px 6px; border: none; border-radius: var(--dsw-radius-sm); background: transparent;
  color: var(--dsw-alias-state-error-primary); font: inherit; font-size: 12px; line-height: 18px;
  text-decoration: underline; text-underline-offset: 2px; cursor: pointer; white-space: nowrap;
}
.ocg-text-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
.ocg-text-danger:disabled { opacity: 0.45; cursor: default; }

.ocg-models { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.ocg-count-pill {
  display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary);
  font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; white-space: nowrap;
}
.ocg-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ocg-search {
  position: relative; display: flex; align-items: center; flex: 1 1 200px; min-width: 150px;
  height: 32px; box-sizing: border-box;
}
.ocg-search-icon { position: absolute; left: 10px; display: inline-flex; color: var(--dsw-alias-label-tertiary); pointer-events: none; }
.ocg-search-input {
  box-sizing: border-box; width: 100%; height: 32px; padding: 0 10px 0 30px;
  border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
  font: inherit; font-size: 13px; line-height: 20px; outline: none;
}
.ocg-search-input::placeholder { color: var(--dsw-alias-label-tertiary); }
.ocg-search-input:focus { border-color: var(--dsw-alias-state-business-primary); }
.ocg-filter-tabs { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-interactive-bg-hover); max-width: 100%; overflow-x: auto; }
.ocg-filter-tab {
  box-sizing: border-box; display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 9px;
  border: none; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-secondary);
  font: inherit; font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer;
}
.ocg-filter-tab:hover { color: var(--dsw-alias-label-primary); }
.ocg-filter-tab.is-active { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 500; box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); }
.ocg-filter-count { font-size: 11px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.ocg-list-actions { display: flex; align-items: center; gap: 8px; }
.ocg-text-btn {
  padding: 0 2px; border: none; background: transparent; color: var(--dsw-alias-label-secondary);
  font: inherit; font-size: 12px; line-height: 18px; text-decoration: underline; text-underline-offset: 2px; cursor: pointer;
}
.ocg-text-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
.ocg-text-btn:disabled { opacity: 0.4; cursor: default; }
.ocg-dot-sep { width: 2px; height: 2px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.ocg-lock-note {
  display: flex; align-items: flex-start; gap: 6px; padding: 7px 9px;
  border-radius: var(--dsw-radius-md); background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
}
.ocg-lock-note-icon { display: inline-flex; flex: none; margin-top: 3px; color: var(--dsw-alias-label-tertiary); }
.ocg-model-list {
  display: flex; flex-direction: column; gap: 6px; max-height: 348px; overflow-y: auto; padding: 2px;
  margin: 0; outline: none; scrollbar-width: thin; scrollbar-color: var(--dsw-alias-scrollbar-bg-l2) transparent;
  border-radius: var(--dsw-radius-md);
}
.ocg-model-list:focus-visible { box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); }
.ocg-model-list::-webkit-scrollbar { width: 8px; }
.ocg-model-list::-webkit-scrollbar-thumb { background: var(--dsw-alias-scrollbar-bg-l2); border-radius: 999px; border: 2px solid transparent; background-clip: padding-box; }
.ocg-model-list::-webkit-scrollbar-thumb:hover { background: var(--dsw-alias-scrollbar-hover-l2); border: 2px solid transparent; background-clip: padding-box; }
.ocg-model {
  box-sizing: border-box; display: flex; align-items: flex-start; gap: 10px; padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md);
  background: transparent; cursor: pointer; transition: background 100ms ease, border-color 100ms ease;
}
.ocg-model:hover { background: var(--dsw-alias-interactive-bg-hover); }
.ocg-model.is-selected { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 36%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 5%, transparent); }
.ocg-model.is-selected:hover { background: var(--dsw-alias-interactive-bg-hover); }
.ocg-model.is-locked { cursor: default; }
.ocg-checkbox {
  flex: none; width: 16px; height: 16px; margin: 2px 0 0; padding: 0;
  accent-color: var(--dsw-alias-state-business-primary); cursor: pointer;
}
.ocg-checkbox:disabled { cursor: default; opacity: 0.8; }
.ocg-model-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1 1 auto; }
.ocg-model-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
.ocg-model-name { font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.ocg-badges { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.ocg-badge {
  display: inline-flex; align-items: center; gap: 3px; height: 17px; padding: 0 5px;
  border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-xs);
  font-size: 10px; line-height: 15px; font-weight: 500; color: var(--dsw-alias-label-secondary); white-space: nowrap;
}
.ocg-badge.is-brand { color: var(--dsw-alias-state-business-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, transparent); }
.ocg-badge.is-success { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 32%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent); }
.ocg-badge.is-warn { color: var(--dsw-alias-state-warn-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 36%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); }
.ocg-model-id { font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
.ocg-model-desc { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.ocg-model-meta { display: flex; flex-wrap: wrap; gap: 2px 12px; margin-top: 1px; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
.ocg-meta-item { white-space: nowrap; }
.ocg-empty { padding: 22px 12px; border: 0.5px dashed var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-lg); text-align: center; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.ocg-footnote { font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-tertiary); }
.ocg-apply-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-top: 2px; }
.ocg-apply-status { flex: 1 1 160px; min-width: 0; font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.ocg-status-ok { color: var(--dsw-alias-state-success-primary); }
.ocg-status-error { color: var(--dsw-alias-state-error-primary); }
.ocg-status-dirty { color: var(--dsw-alias-state-warn-primary); }
.ocg-status-muted { color: var(--dsw-alias-label-tertiary); }
.ocg-btn {
  box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 34px; padding: 0 13px; border: none; border-radius: var(--dsw-radius-md);
  font: inherit; font-size: 13px; line-height: 20px; font-weight: 500; cursor: pointer; white-space: nowrap;
}
.ocg-btn-sm { height: 32px; padding: 0 11px; font-size: 12px; }
.ocg-btn-primary { background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-button-info-fill)); color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-on-color)); }
.ocg-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-button-info-hover)); }
.ocg-btn-secondary { border: 0.5px solid var(--dsw-alias-border-l3); background: transparent; color: var(--dsw-alias-label-primary); }
.ocg-btn-secondary:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.ocg-btn-danger { background: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-on-color)); }
.ocg-btn:disabled { opacity: 0.4; cursor: default; }
.ocg-btn:focus-visible, .ocg-text-btn:focus-visible, .ocg-filter-tab:focus-visible, .ocg-link-btn:focus-visible, .ocg-search-input:focus-visible, .ocg-key-input:focus-visible, .ocg-key-reveal:focus-visible, .ocg-text-danger:focus-visible, .ocg-checkbox:focus-visible {
  outline: none; box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
}
.ocg-alert {
  display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; border-radius: var(--dsw-radius-md);
  font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
}
.ocg-alert.is-warn { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); }
.ocg-alert.is-info { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); }
.ocg-alert-dot { flex: none; width: 6px; height: 6px; margin-top: 6px; border-radius: 50%; background: currentColor; }
.ocg-alert-text { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.ocg-link-btn { flex: none; align-self: flex-start; padding: 0 2px; border: none; border-radius: var(--dsw-radius-xs); background: transparent; color: inherit; font: inherit; font-size: 12px; line-height: 18px; font-weight: 500; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
.ocg-skeleton-ring {
  width: 58px; height: 58px; border-radius: 50%; flex: none;
  background: var(--dsw-alias-interactive-bg-hover);
  animation: ocg-pulse 1.4s ease-in-out infinite;
}
.ocg-skeleton-line { width: 64px; height: 10px; border-radius: 5px; background: var(--dsw-alias-interactive-bg-hover); animation: ocg-pulse 1.4s ease-in-out infinite; }
.ocg-skeleton-title { width: 120px; height: 14px; border-radius: 7px; background: var(--dsw-alias-interactive-bg-hover); animation: ocg-pulse 1.4s ease-in-out infinite; }
.ocg-skeleton-card { display: flex; flex-direction: column; gap: 16px; }
.ocg-settings { display: flex; flex-direction: column; gap: 20px; max-width: 720px; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); }
.ocg-settings-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 12px; }
.ocg-settings-head > div { min-width: 0; }
.ocg-settings-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.ocg-settings-intro { margin: 6px 0 0; max-width: 600px; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-tertiary); }
.ocg-settings-card {
  box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; padding: 16px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1));
}
.ocg-settings-card-models { padding-top: 14px; }
.ocg-settings .ocg-quota-tile { background: var(--dsw-alias-bg-base); }
.ocg-refresh-btn { flex: none; }
.ocg-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ocg-spin { animation: ocg-spin 800ms linear infinite; }
@keyframes ocg-spin { to { transform: rotate(360deg); } }
@keyframes ocg-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
@media (max-width: 700px) {
  .ocg-quota-grid { gap: 6px; }
  .ocg-quota-tile { padding: 10px 4px 8px; }
  .ocg-model { padding: 8px; }
  .ocg-settings-card { padding: 12px; }
  .ocg-section-sub { max-width: none; }
  .ocg-settings-head { grid-template-columns: minmax(0, 1fr); }
  .ocg-refresh-btn { justify-self: start; }
}
@media (prefers-reduced-motion: reduce) {
  .ocg-ring-progress, .ocg-model { transition: none; }
  .ocg-spin, .ocg-skeleton-ring, .ocg-skeleton-line, .ocg-skeleton-title { animation: none; }
}
`

    function apply(ctx) {
      const store = createStore()
      const tFallback = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'opencode-go-hub: locale dictionaries')
      if (typeof document !== 'undefined') {
        ctx.effect(() => {
          const style = document.createElement('style')
          style.id = 'ocg-hub-style'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'opencode-go-hub: styles')
      }
      function UsageStatEntry(props) {
        const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
        return h(UsageStat, { t: props.t || tFallback, snap, store })
      }
      function SettingsEntry(props) {
        const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
        return h(SettingsPage, { t: props.t || tFallback, snap, store })
      }
      ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'opencode-go-hub',
        order: 2,
        locale: NS,
      }, UsageStatEntry))
      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'opencode-go',
        order: 15,
        label: () => ctx.locale.bind(NS)('nav'),
        locale: NS,
      }, SettingsEntry))
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    }
  },
})

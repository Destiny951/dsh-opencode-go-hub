/**
 * OpenCode Go Hub — Host half.
 *
 * - Fetches the live OpenCode Go chat catalog and usage meters with the
 *   credential stored under OPENCODE_GO_API_KEY (or resolved from the route
 *   currently installed in llm-pi-ai).
 * - Owns the OpenCode Go service end to end from the plugin's own settings:
 *   saves the API key through the Harness credential store, keeps the chosen
 *   model list under $DSH_HOME/opencode-go-hub/state.json, and reconciles the
 *   pi-ai `opencode-go` provider (plus small companion routes for live models
 *   the installed pi-ai catalog does not know yet) against that saved state.
 *   Removing the provider from the native Models page therefore does not
 *   disable the plugin: the provider is restored from the plugin's own state.
 * - Serves the same-origin JSON API consumed by client.js. The secret never
 *   leaves the Host; state only carries credential description (configured,
 *   source, writable, masked preview).
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const name = 'opencode-go-hub'
export const inject = ['webServer']

const HUB = 'opencode-go-hub'
const PROVIDER = 'opencode-go'
const CREDENTIAL_REF = 'OPENCODE_GO_API_KEY'
const API_BASE = 'https://opencode.ai/inference/go/v1'
const ROUTE_PREFIX = '/opencode-go-hub'
const USER_AGENT = 'dsh-opencode-go-hub/1.0.0'
const MODELS_TTL_MS = 10 * 60 * 1000
const QUOTA_TTL_MS = 40 * 1000
const FETCH_TIMEOUT_MS = 15_000
const MAX_BODY_BYTES = 64 * 1024
const STATE_VERSION = 1

/** Companion routes for live models the installed pi-ai catalog does not list yet. */
const AUX = {
  'openai-completions': {
    key: 'opencode-go-completions',
    displayName: 'OpenCode Go · Completions',
    baseURL: 'https://opencode.ai/inference/go/openai/v1',
  },
  'openai-responses': {
    key: 'opencode-go-responses',
    displayName: 'OpenCode Go · Responses',
    baseURL: 'https://opencode.ai/inference/go/openai/v1',
  },
  'anthropic-messages': {
    key: 'opencode-go-messages',
    displayName: 'OpenCode Go · Messages',
    baseURL: 'https://opencode.ai/inference/go/anthropic',
  },
  'google-generative-ai': {
    key: 'opencode-go-google',
    displayName: 'OpenCode Go · Google',
    baseURL: 'https://opencode.ai/inference/go/google/v1beta',
  },
}
const AUX_KEYS = Object.values(AUX).map(def => def.key)
const AUX_BY_KEY = new Map(Object.entries(AUX).map(([api, def]) => [def.key, { api, ...def }]))
const MANAGED_ROUTE_KEYS = [PROVIDER, ...AUX_KEYS]

class HubError extends Error {
  constructor(code, message, extra = {}) {
    super(message)
    this.code = code
    Object.assign(this, extra)
  }
}

function errorPayload(error) {
  if (error instanceof HubError) {
    return {
      code: error.code,
      message: error.message,
      ...(error.status === undefined ? {} : { status: error.status }),
      ...(error.ref === undefined ? {} : { ref: error.ref }),
    }
  }
  return { code: 'INTERNAL', message: error instanceof Error ? error.message : String(error) }
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function positiveInt(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : fallback
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

/** Deep JSON equality that ignores object key order. */
function deepEqual(left, right) {
  if (left === right) return true
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false
    return left.every((item, index) => deepEqual(item, right[index]))
  }
  if (isPlainObject(left) && isPlainObject(right)) {
    const leftKeys = Object.keys(left)
    const rightKeys = Object.keys(right)
    if (leftKeys.length !== rightKeys.length) return false
    return leftKeys.every(key => Object.prototype.hasOwnProperty.call(right, key) && deepEqual(left[key], right[key]))
  }
  return false
}

function jsonResponse(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  })
  res.end(body)
}

function readBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > limit) {
        reject(new HubError('BODY_TOO_LARGE', 'Request body is too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

// ---------------------------------------------------------------------------
// Plugin-owned selection state (no secret; model identifiers + route entries)
// ---------------------------------------------------------------------------

function stateFilePath() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, HUB, 'state.json')
}

function sanitizeSavedEntry(entry) {
  if (!isPlainObject(entry) || typeof entry.id !== 'string' || entry.id === '') return null
  const copy = clone(entry)
  if (typeof copy.name !== 'string' || copy.name === '') copy.name = copy.id
  if (!Array.isArray(copy.input) || copy.input.length === 0) copy.input = ['text']
  return copy
}

function normalizeSavedState(raw) {
  if (!isPlainObject(raw) || raw.version !== STATE_VERSION || !Array.isArray(raw.models)) return null
  const seen = new Set()
  const models = []
  for (const item of raw.models) {
    if (!isPlainObject(item)) continue
    const entry = sanitizeSavedEntry(item.entry)
    if (entry === null || seen.has(entry.id)) continue
    seen.add(entry.id)
    let nativeApi = typeof item.nativeApi === 'string' && AUX[item.nativeApi] !== undefined ? item.nativeApi : null
    let routeKey = typeof item.routeKey === 'string' && MANAGED_ROUTE_KEYS.includes(item.routeKey) ? item.routeKey : null
    if (routeKey === null && nativeApi !== null) routeKey = AUX[nativeApi].key
    if (routeKey === null) routeKey = PROVIDER
    if (routeKey !== PROVIDER) {
      const def = AUX_BY_KEY.get(routeKey)
      if (def === undefined) { routeKey = PROVIDER; nativeApi = null }
      else if (nativeApi === null) nativeApi = def.api
    }
    models.push({
      id: entry.id,
      routeKey,
      nativeApi: nativeApi ?? 'openai-completions',
      entry,
    })
  }
  if (models.length === 0) return null
  return { version: STATE_VERSION, models }
}

function readSavedStateFromDisk() {
  try {
    const text = fs.readFileSync(stateFilePath(), 'utf8')
    const normalized = normalizeSavedState(JSON.parse(text))
    if (normalized === null) return { state: null, corrupted: true }
    return { state: normalized, corrupted: false }
  } catch (error) {
    if (error && error.code === 'ENOENT') return { state: null, corrupted: false }
    return { state: null, corrupted: true, message: error instanceof Error ? error.message : String(error) }
  }
}

function writeSavedStateToDisk(state) {
  const file = stateFilePath()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(temp, JSON.stringify(state, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 })
  fs.renameSync(temp, file)
}

/** Records recovered from the config currently mounted in llm-pi-ai. */
function recordsFromConfig(configState) {
  const records = []
  const seen = new Set()
  const add = (entry, routeKey, nativeApi) => {
    const copy = sanitizeSavedEntry(entry)
    if (copy === null || seen.has(copy.id)) return
    seen.add(copy.id)
    records.push({ id: copy.id, routeKey, nativeApi, entry: copy })
  }
  if (isPlainObject(configState.route) && Array.isArray(configState.route.models)) {
    for (const entry of configState.route.models) add(entry, PROVIDER, 'openai-completions')
  }
  for (const [api, def] of Object.entries(AUX)) {
    const route = configState.providers[def.key]
    if (!isPlainObject(route) || !Array.isArray(route.models)) continue
    for (const entry of route.models) add(entry, def.key, api)
  }
  return records
}

function existingEntriesFromConfig(configState) {
  const entries = new Map()
  for (const route of [configState.route, ...AUX_KEYS.map(key => configState.providers[key])]) {
    if (!isPlainObject(route) || !Array.isArray(route.models)) continue
    for (const entry of route.models) {
      if (isPlainObject(entry) && typeof entry.id === 'string') entries.set(entry.id, entry)
    }
  }
  return entries
}

// ---------------------------------------------------------------------------
// Credentials
// ---------------------------------------------------------------------------

/** Resolve the credential reference through the harness seam, then the process environment. */
async function resolveCredential(ctx, ref) {
  const credentials = ctx.get('credentials')
  if (credentials !== undefined && typeof credentials.resolve === 'function') {
    try {
      const hit = await credentials.resolve(ref)
      if (hit !== undefined && typeof hit.value === 'string' && hit.value.trim() !== '') {
        return hit.value.trim()
      }
    } catch (error) {
      throw new HubError(
        'CREDENTIAL_ERROR',
        `Unable to read OpenCode Go credential ${ref}: ${error instanceof Error ? error.message : String(error)}`,
        { ref },
      )
    }
  }
  const ambient = process.env[ref]
  if (typeof ambient === 'string' && ambient.trim() !== '') return ambient.trim()
  throw new HubError(
    'MISSING_CREDENTIAL',
    `OpenCode Go credential ${ref} is not configured. Save the key in Settings → OpenCode Go or export ${ref}.`,
    { ref },
  )
}

/** Describe the configured credential without revealing its value. */
async function describeCredential(ctx, ref) {
  const credentials = ctx.get('credentials')
  const info = { ref, configured: false, writable: false }
  if (credentials !== undefined && typeof credentials.describe === 'function') {
    try {
      const described = await credentials.describe(ref)
      if (isPlainObject(described)) {
        info.configured = described.configured === true
        info.writable = described.writable === true
        if (typeof described.source === 'string') info.source = described.source
        if (typeof described.masked === 'string' && described.masked !== '') info.masked = described.masked
      }
    } catch { /* describe is best-effort; fall back to the ambient check below */ }
  }
  if (!info.configured) {
    const ambient = process.env[ref]
    if (typeof ambient === 'string' && ambient.trim() !== '') {
      info.configured = true
      info.source = 'environment'
      info.writable = credentials !== undefined && typeof credentials.set === 'function'
    }
  }
  return info
}

// ---------------------------------------------------------------------------
// OpenCode Go upstream normalization
// ---------------------------------------------------------------------------

/** Chat model ids the installed pi-ai catalog already ships for the opencode-go route. */
let knownIdsCache
function piAiCatalogCandidates() {
  const tail = ['@earendil-works', 'pi-ai', 'dist', 'providers', 'data', 'opencode-go.json']
  const candidates = []
  const installDir = process.env.DSH_INSTALL_DIR
  if (typeof installDir === 'string' && installDir !== '') {
    let current = path.resolve(installDir)
    for (let depth = 0; depth < 8; depth++) {
      candidates.push(path.join(current, ...tail))
      const parent = path.dirname(current)
      if (parent === current) break
      current = parent
    }
  }
  if (typeof process.resourcesPath === 'string' && process.resourcesPath !== '') {
    candidates.push(path.join(process.resourcesPath, 'app.asar', 'dsh', 'node_modules', ...tail))
  }
  if (typeof process.execPath === 'string' && process.execPath !== '') {
    candidates.push(path.join(path.dirname(process.execPath), 'resources', 'app.asar', 'dsh', 'node_modules', ...tail))
  }
  candidates.push(path.join(process.cwd(), 'node_modules', ...tail))
  return candidates
}

function knownModelIds() {
  if (knownIdsCache !== undefined) return knownIdsCache
  const known = new Set()
  try {
    const catalogPath = piAiCatalogCandidates().find(candidate => fs.existsSync(candidate))
    if (catalogPath === undefined) throw new Error('installed pi-ai opencode-go.json was not found')
    const data = JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
    for (const group of Object.values(data)) {
      if (!isPlainObject(group)) continue
      for (const [key, model] of Object.entries(group)) {
        if (key.startsWith('chat:') && model && typeof model.id === 'string') known.add(model.id)
      }
    }
  } catch (error) {
    throw new HubError(
      'PI_AI_CATALOG_UNAVAILABLE',
      `Could not read the installed pi-ai opencode-go catalog: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
  knownIdsCache = known
  return known
}

function pickNativeApi(model) {
  const keys = isPlainObject(model.api) ? Object.keys(model.api) : []
  if (keys.includes('chat-completions')) return 'openai-completions'
  if (keys.includes('responses')) return 'openai-responses'
  if (keys.includes('messages')) return 'anthropic-messages'
  if (keys.includes('generate-content') || keys.includes('interactions')) return 'google-generative-ai'
  const recommended = typeof model.recommended_api === 'string' ? model.recommended_api : ''
  if (recommended === 'responses' || recommended.includes('responses')) return 'openai-responses'
  if (recommended.includes('messages') || recommended.includes('anthropic')) return 'anthropic-messages'
  if (recommended.includes('generate-content') || recommended.includes('google')) return 'google-generative-ai'
  return 'openai-completions'
}

function normalizeModel(model, knownIds) {
  const id = typeof model?.id === 'string' ? model.id : ''
  if (id === '') return null
  // Only ordinary chat models are selectable in DSH's model picker.
  if (typeof model.type === 'string' && model.type !== 'chat') return null
  const rawInput = Array.isArray(model.modalities?.input) ? model.modalities.input : ['text']
  const input = []
  if (rawInput.some(item => typeof item === 'string' && item.startsWith('text'))) input.push('text')
  if (input.length === 0) input.push('text')
  if (rawInput.some(item => typeof item === 'string' && item.startsWith('image'))) input.push('image')
  const price = model.cost?.text?.input?.price
  const priceOut = model.cost?.text?.output?.price
  const inputPrice = typeof price === 'number' && Number.isFinite(price) ? price : 0
  const outputPrice = typeof priceOut === 'number' && Number.isFinite(priceOut) ? priceOut : 0
  const cacheRead = model.cost?.text?.input?.cache?.read
  const nativeApi = pickNativeApi(model)
  const known = knownIds.has(id)
  const aux = AUX[nativeApi] ?? AUX['openai-completions']
  const efforts = Array.isArray(model.capabilities?.reasoning?.effort)
    ? model.capabilities.reasoning.effort.filter(item => typeof item === 'string')
    : []
  return {
    id,
    name: typeof model.name === 'string' && model.name.trim() !== '' ? model.name : id,
    canonicalId: typeof model.canonical_id === 'string' ? model.canonical_id : '',
    description: typeof model.description === 'string' ? model.description : '',
    contextWindow: positiveInt(model.limit?.context, 128_000),
    maxTokens: positiveInt(model.limit?.output, 128_000),
    input,
    reasoning: model.capabilities?.reasoning?.supported === true,
    efforts,
    free: inputPrice === 0 && outputPrice === 0,
    pricing: {
      input: inputPrice,
      output: outputPrice,
      cacheRead: typeof cacheRead === 'number' && Number.isFinite(cacheRead) ? cacheRead : 0,
    },
    allowance: {
      go: typeof model.go?.monthly_usage?.go === 'number' ? model.go.monthly_usage.go : null,
      goPlus: typeof model.go?.monthly_usage?.['go-plus'] === 'number' ? model.go.monthly_usage['go-plus'] : null,
      goTeams: typeof model.go?.monthly_usage?.['go-teams'] === 'number' ? model.go.monthly_usage['go-teams'] : null,
    },
    training: model.go?.training === true,
    zdr: model.go?.zdr === true,
    limitedRegions: model.go?.limited_regions === true,
    featured: model.go?.featured === true,
    known,
    nativeApi,
    routeKey: known ? PROVIDER : aux.key,
    routeDisplayName: known ? 'OpenCode Go' : aux.displayName,
  }
}

/** Normalize an upstream model response into the chat catalog we can serve. */
function normalizeCatalog(json, knownIds) {
  const raw = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : Array.isArray(json?.models) ? json.models : null
  if (raw === null) {
    throw new HubError('UPSTREAM_BAD_RESPONSE', 'OpenCode Go models endpoint returned an unexpected shape')
  }
  const seen = new Set()
  const result = []
  for (const item of raw) {
    const model = normalizeModel(item, knownIds)
    if (model === null || seen.has(model.id)) continue
    seen.add(model.id)
    result.push(model)
  }
  if (result.length === 0) {
    throw new HubError('UPSTREAM_BAD_RESPONSE', 'OpenCode Go models endpoint returned no usable chat models')
  }
  return result
}

function normalizeQuota(json) {
  const usage = json?.usage
  if (!isPlainObject(usage)) {
    throw new HubError('UPSTREAM_BAD_RESPONSE', 'OpenCode Go usage endpoint returned an unexpected shape')
  }
  const meters = {}
  for (const name of ['rolling', 'weekly', 'monthly']) {
    const meter = usage[name]
    if (!isPlainObject(meter) || typeof meter.percent !== 'number' || !Number.isFinite(meter.percent)) {
      throw new HubError('UPSTREAM_BAD_RESPONSE', `OpenCode Go usage response is missing the ${name} meter`)
    }
    meters[name] = {
      status: typeof meter.status === 'string' ? meter.status : 'ok',
      percent: Math.max(0, Math.min(100, Math.round(meter.percent))),
      resetsAt: typeof meter.resetsAt === 'string' ? meter.resetsAt : null,
    }
  }
  return meters
}

async function upstreamJson(url, key, signal) {
  const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS)
  const combined = signal === undefined ? timeout : AbortSignal.any([signal, timeout])
  let response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
      },
      signal: combined,
    })
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new HubError('UPSTREAM_TIMEOUT', `OpenCode Go request timed out: ${url}`)
    }
    throw new HubError('UPSTREAM_NETWORK', `Unable to reach OpenCode Go: ${error instanceof Error ? error.message : String(error)}`)
  }
  const text = await response.text()
  if (!response.ok) {
    let detail = ''
    try {
      const parsed = JSON.parse(text)
      detail = typeof parsed?.error?.message === 'string' ? parsed.error.message : typeof parsed?.message === 'string' ? parsed.message : ''
    } catch { /* non-JSON error body */ }
    if (detail.length > 280) detail = detail.slice(0, 280) + '…'
    const suffix = detail === '' ? '' : ` — ${detail}`
    if (response.status === 401) {
      throw new HubError('UPSTREAM_AUTH', `OpenCode Go rejected the credential (HTTP 401)${suffix}`, { status: 401 })
    }
    if (response.status === 403) {
      throw new HubError('UPSTREAM_FORBIDDEN', `OpenCode Go refused this request (HTTP 403)${suffix}`, { status: 403 })
    }
    if (response.status === 429) {
      throw new HubError('UPSTREAM_RATE_LIMIT', `OpenCode Go rate limited this request (HTTP 429)${suffix}`, { status: 429 })
    }
    throw new HubError('UPSTREAM_HTTP', `OpenCode Go returned HTTP ${response.status}${suffix}`, { status: response.status })
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new HubError('UPSTREAM_BAD_RESPONSE', `OpenCode Go returned invalid JSON from ${url}`)
  }
}

// ---------------------------------------------------------------------------
// Config reconciliation
// ---------------------------------------------------------------------------

/** Read the live profile configuration relevant to the Hub. */
function readConfigState(ctx) {
  const editor = ctx.get('configEditor')
  if (editor === undefined) {
    return { editor: undefined, entry: undefined, config: {}, providers: {}, route: undefined, defaultConfig: undefined }
  }
  const entries = editor.entries()
  const entry = entries.find(item => item.options?.id === 'llm-pi-ai')
  const config = isPlainObject(entry?.options?.config) ? entry.options.config : {}
  const providers = isPlainObject(config.providers) ? config.providers : {}
  const route = isPlainObject(providers[PROVIDER]) ? providers[PROVIDER] : undefined
  const defaultEntry = entries.find(item => item.options?.id === 'agent-default-model')
  const defaultConfig = isPlainObject(defaultEntry?.options?.config) ? defaultEntry.options.config : undefined
  return { editor, entry, config, providers, route, defaultConfig }
}

function routeCredentialRef(route) {
  return route && typeof route.apiKeyEnv === 'string' && route.apiKeyEnv.trim() !== '' ? route.apiKeyEnv.trim() : CREDENTIAL_REF
}

/** Translate one live catalog item into the compact profile entry pi-ai accepts. */
function makeRouteModelEntry(model, existing) {
  const entry = {
    id: model.id,
    name: model.name,
    contextWindow: model.contextWindow,
    maxTokens: model.maxTokens,
    input: model.input.length > 0 ? model.input : ['text'],
  }
  if (isPlainObject(existing)) {
    // Keep fields the user added by hand (reasoningEfforts, compat, …).
    return { ...clone(existing), ...entry }
  }
  return entry
}

/** Build the selection records for the chosen ids from the live catalog. */
function recordsFromSelection(chosenIds, catalog, existingEntries, fallbackRecords) {
  const chosen = chosenIds instanceof Set ? chosenIds : new Set(chosenIds)
  const records = []
  const used = new Set()
  for (const model of catalog) {
    if (!chosen.has(model.id)) continue
    used.add(model.id)
    records.push({
      id: model.id,
      routeKey: model.routeKey,
      nativeApi: model.nativeApi,
      entry: makeRouteModelEntry(model, existingEntries.get(model.id)),
    })
  }
  // Stale ids that are no longer in the live catalog remain unchanged when kept selected.
  for (const id of chosen) {
    if (used.has(id)) continue
    const existing = existingEntries.get(id)
    const fallback = fallbackRecords?.find(record => record.id === id)
    if (existing !== undefined) {
      const routeKey = fallback?.routeKey ?? PROVIDER
      records.push({
        id,
        routeKey,
        nativeApi: fallback?.nativeApi ?? AUX_BY_KEY.get(routeKey)?.api ?? 'openai-completions',
        entry: sanitizeSavedEntry(existing),
      })
    } else if (fallback !== undefined) {
      records.push(clone(fallback))
    }
  }
  return records.filter(record => record.entry !== null)
}

/** Build the next llm-pi-ai config from plugin-owned selection records. */
function buildNextConfigFromRecords(current, records) {
  const providers = isPlainObject(current?.providers) ? { ...current.providers } : {}
  const existingMain = isPlainObject(providers[PROVIDER]) ? providers[PROVIDER] : {}
  const nextProviders = { ...providers }
  const main = records.filter(record => record.routeKey === PROVIDER).map(record => clone(record.entry))
  nextProviders[PROVIDER] = {
    ...existingMain,
    ...(existingMain.apiKeyEnv === undefined ? { apiKeyEnv: CREDENTIAL_REF } : {}),
    models: main,
  }
  for (const [api, def] of Object.entries(AUX)) {
    const group = records.filter(record => record.routeKey === def.key).map(record => clone(record.entry))
    if (group.length === 0) {
      delete nextProviders[def.key]
      continue
    }
    const existingAux = isPlainObject(providers[def.key]) ? providers[def.key] : {}
    nextProviders[def.key] = {
      ...existingAux,
      displayName: typeof existingAux.displayName === 'string' && existingAux.displayName !== '' ? existingAux.displayName : def.displayName,
      api,
      baseURL: typeof existingAux.baseURL === 'string' && existingAux.baseURL !== '' ? existingAux.baseURL : def.baseURL,
      apiKeyEnv: typeof existingAux.apiKeyEnv === 'string' && existingAux.apiKeyEnv !== ''
        ? existingAux.apiKeyEnv
        : (nextProviders[PROVIDER].apiKeyEnv ?? CREDENTIAL_REF),
      models: group,
    }
  }
  return { ...current, providers: nextProviders }
}

function configMatchesRecords(configState, records) {
  const next = buildNextConfigFromRecords(configState.config, records)
  return MANAGED_ROUTE_KEYS.every(key => deepEqual(configState.providers[key], next.providers[key]))
}

/** Derive the current selection from config + live catalog for legacy/unmanaged cases. */
function deriveSelectionFromConfig(configState, catalog, knownIds) {
  const selected = []
  const add = (id) => { if (typeof id === 'string' && id !== '' && !selected.includes(id)) selected.push(id) }
  const route = configState.route
  if (route !== undefined) {
    if (Array.isArray(route.models)) {
      for (const model of route.models) add(model?.id)
    } else {
      for (const model of catalog) if (knownIds.has(model.id)) add(model.id)
    }
  }
  for (const def of Object.values(AUX)) {
    const auxRoute = configState.providers[def.key]
    if (!isPlainObject(auxRoute) || !Array.isArray(auxRoute.models)) continue
    for (const model of auxRoute.models) add(model?.id)
  }
  return { selectedIds: selected, providerConfigured: route !== undefined }
}

// ---------------------------------------------------------------------------
// Hub instance: cache, key management, selection management, request handlers
// ---------------------------------------------------------------------------

function createHub(ctx) {
  const cache = {
    catalog: null,
    catalogAt: 0,
    catalogError: null,
    quota: null,
    quotaAt: 0,
    quotaError: null,
  }
  const inflight = new Map()
  let savedStateLoaded = false
  let savedState = null
  let corruptStateWarning = null
  let operationTail = Promise.resolve()

  function runExclusive(task) {
    const run = operationTail.then(task, task)
    operationTail = run.catch(() => undefined)
    return run
  }

  function getSavedState() {
    if (!savedStateLoaded) {
      savedStateLoaded = true
      const result = readSavedStateFromDisk()
      savedState = result.state
      if (result.corrupted) {
        corruptStateWarning = result.message ?? 'state file is not a valid OpenCode Go Hub selection'
        ctx.logger?.warn?.(`opencode-go-hub: ignoring unreadable selection state: ${corruptStateWarning}`)
      }
    }
    return savedState
  }

  function setSavedState(records) {
    const next = normalizeSavedState({ version: STATE_VERSION, models: records })
    if (next === null) throw new HubError('EMPTY_SELECTION', 'At least one model must remain selected')
    writeSavedStateToDisk(next)
    savedState = next
    savedStateLoaded = true
    corruptStateWarning = null
  }

  /** Seed plugin-owned selection from an existing manual provider config on first adoption. */
  function adoptManualConfigIfNeeded(configState) {
    if (getSavedState() !== null) return savedState
    const records = recordsFromConfig(configState)
    if (records.length === 0) return null
    try {
      setSavedState(records)
    } catch (error) {
      ctx.logger?.warn?.(`opencode-go-hub: could not persist migrated selection: ${error instanceof Error ? error.message : String(error)}`)
    }
    return getSavedState()
  }

  async function currentCredential() {
    const snapshot = readConfigState(ctx)
    const ref = routeCredentialRef(snapshot.route)
    const key = await resolveCredential(ctx, ref)
    return { key, ref }
  }

  function singleFlight(name, run) {
    const existing = inflight.get(name)
    if (existing !== undefined) return existing
    const promise = Promise.resolve().then(run).finally(() => inflight.delete(name))
    inflight.set(name, promise)
    return promise
  }

  async function ensureCatalog(force) {
    if (!force && cache.catalog !== null && Date.now() - cache.catalogAt < MODELS_TTL_MS) {
      return cache.catalog
    }
    return singleFlight(force ? 'catalog-force' : 'catalog', async () => {
      try {
        const { key } = await currentCredential()
        const json = await upstreamJson(`${API_BASE}/models`, key)
        cache.catalog = normalizeCatalog(json, knownModelIds())
        cache.catalogAt = Date.now()
        cache.catalogError = null
        return cache.catalog
      } catch (error) {
        cache.catalogError = errorPayload(error)
        throw error
      }
    })
  }

  async function ensureQuota(force) {
    if (!force && cache.quota !== null && Date.now() - cache.quotaAt < QUOTA_TTL_MS) {
      return cache.quota
    }
    return singleFlight(force ? 'quota-force' : 'quota', async () => {
      try {
        const { key } = await currentCredential()
        const json = await upstreamJson(`${API_BASE}/usage`, key)
        cache.quota = normalizeQuota(json)
        cache.quotaAt = Date.now()
        cache.quotaError = null
        return cache.quota
      } catch (error) {
        cache.quotaError = errorPayload(error)
        throw error
      }
    })
  }

  /** Reconcile the plugin-owned provider into llm-pi-ai. Caller holds the operation queue. */
  async function syncManagedProviderUnlocked() {
    const configState = readConfigState(ctx)
    if (configState.editor === undefined || configState.entry === undefined) return { changed: false }
    const state = adoptManualConfigIfNeeded(configState)
    if (state === null) return { changed: false }
    if (configMatchesRecords(configState, state.models)) return { changed: false }
    await configState.editor.edit(configState.entry, current => buildNextConfigFromRecords(current, state.models))
    return { changed: true }
  }

  function scheduleSyncManagedProvider() {
    return runExclusive(() => syncManagedProviderUnlocked()).catch((error) => {
      ctx.logger?.warn?.(`opencode-go-hub: could not reconcile managed provider: ${error instanceof Error ? error.message : String(error)}`)
      return { changed: false }
    })
  }

  async function buildState() {
    const credential = await describeCredential(ctx, routeCredentialRef(readConfigState(ctx).route))
    if (!credential.configured) {
      // Avoid noisy upstream credential errors for a key the user has not saved yet.
      cache.catalogError = { code: 'MISSING_CREDENTIAL', message: 'OpenCode Go API key is not configured', ref: credential.ref }
      cache.quotaError = { code: 'MISSING_CREDENTIAL', message: 'OpenCode Go API key is not configured', ref: credential.ref }
    } else {
      await Promise.allSettled([ensureCatalog(false), ensureQuota(false)])
    }
    const configState = readConfigState(ctx)
    const knownIds = knownModelIds()
    const liveCatalog = cache.catalog ?? []
    const catalog = liveCatalog.map(model => ({ ...model }))
    const liveIds = new Set(catalog.map(model => model.id))
    const state = getSavedState()

    // Show still-selected ids that vanished from the live catalog, so users can deselect them.
    if (state !== null && credential.configured) {
      for (const record of state.models) {
        if (liveIds.has(record.id)) continue
        const entry = record.entry
        liveIds.add(record.id)
        const auxDef = AUX_BY_KEY.get(record.routeKey)
        catalog.push({
          id: record.id,
          name: entry.name ?? record.id,
          canonicalId: '',
          description: '',
          contextWindow: positiveInt(entry.contextWindow, 128_000),
          maxTokens: positiveInt(entry.maxTokens, 128_000),
          input: Array.isArray(entry.input) && entry.input.length > 0 ? entry.input : ['text'],
          reasoning: false,
          efforts: [],
          free: false,
          pricing: { input: 0, output: 0, cacheRead: 0 },
          allowance: { go: null, goPlus: null, goTeams: null },
          training: false,
          zdr: false,
          limitedRegions: false,
          featured: false,
          known: record.routeKey === PROVIDER,
          stale: true,
          nativeApi: record.nativeApi,
          routeKey: record.routeKey,
          routeDisplayName: auxDef?.displayName ?? 'OpenCode Go',
        })
      }
    }

    const selection = state !== null
      ? { selectedIds: state.models.map(record => record.id), providerConfigured: configState.route !== undefined }
      : deriveSelectionFromConfig(configState, catalog, knownIds)
    const defaultProvider = typeof configState.defaultConfig?.provider === 'string' ? configState.defaultConfig.provider : null
    const defaultModel = typeof configState.defaultConfig?.model === 'string' ? configState.defaultConfig.model : null
    const mainRoute = configState.route
    const configError = configState.editor === undefined || configState.entry === undefined
      ? { code: 'CONFIG_UNAVAILABLE', message: 'The profile configuration editor or llm-pi-ai row is not available' }
      : null

    return {
      fetchedAt: new Date().toISOString(),
      provider: {
        id: PROVIDER,
        displayName: 'OpenCode Go',
        credentialRef: routeCredentialRef(mainRoute),
        configured: mainRoute !== undefined,
        defaultProvider,
        defaultModel,
      },
      config: {
        available: configState.editor !== undefined && configState.entry !== undefined,
        providerConfigured: selection.providerConfigured,
        pluginManaged: state !== null,
        routeModelCount: Array.isArray(mainRoute?.models) ? mainRoute.models.length : null,
        auxiliaryRoutes: AUX_KEYS.filter(key => isPlainObject(configState.providers[key]) || (state !== null && state.models.some(record => record.routeKey === key))),
        stateWarning: corruptStateWarning,
      },
      credential,
      selection: {
        selectedIds: selection.selectedIds,
        lockedModelId: defaultProvider === PROVIDER ? defaultModel : null,
      },
      catalog,
      catalogFetchedAt: cache.catalogAt > 0 ? new Date(cache.catalogAt).toISOString() : null,
      catalogError: cache.catalogError,
      quota: cache.quota,
      quotaFetchedAt: cache.quotaAt > 0 ? new Date(cache.quotaAt).toISOString() : null,
      quotaError: cache.quotaError,
      error: configError,
    }
  }

  /** Apply a new selection. Caller holds the operation queue. */
  async function applySelectionUnlocked(selectedIds) {
    if (!Array.isArray(selectedIds) || selectedIds.some(id => typeof id !== 'string' || id === '')) {
      throw new HubError('INVALID_ARGUMENT', 'selectedIds must be an array of non-empty model ids')
    }
    const unique = [...new Set(selectedIds)]
    if (unique.length === 0) throw new HubError('EMPTY_SELECTION', 'At least one model must remain selected')
    const configState = readConfigState(ctx)
    if (configState.editor === undefined || configState.entry === undefined) {
      throw new HubError('CONFIG_UNAVAILABLE', 'The profile configuration editor or llm-pi-ai row is unavailable')
    }
    let catalog = cache.catalog
    if (catalog === null) {
      try {
        catalog = await ensureCatalog(false)
      } catch (error) {
        throw new HubError('CATALOG_UNAVAILABLE', 'The live OpenCode Go catalog could not be loaded; retry before applying', {
          detail: errorPayload(error),
        })
      }
    }
    const catalogIds = new Set(catalog.map(model => model.id))
    const existingEntries = existingEntriesFromConfig(configState)
    const existingConfigRecords = recordsFromConfig(configState)
    const savedRecords = getSavedState()?.models ?? []
    const existingIds = new Set([
      ...existingEntries.keys(),
      ...savedRecords.map(record => record.id),
    ])
    const unknown = unique.filter(id => !catalogIds.has(id) && !existingIds.has(id))
    if (unknown.length > 0) {
      throw new HubError('INVALID_MODEL', `Unknown model id(s): ${unknown.slice(0, 5).join(', ')}`)
    }
    const lockedModelId = configState.defaultConfig?.provider === PROVIDER && typeof configState.defaultConfig?.model === 'string'
      ? configState.defaultConfig.model
      : null
    if (lockedModelId !== null && !unique.includes(lockedModelId)) {
      throw new HubError(
        'DEFAULT_MODEL_REQUIRED',
        `The current default model "${lockedModelId}" must remain selected. Change the default model first or keep it enabled.`,
        { ref: lockedModelId },
      )
    }
    const fallbackRecords = savedRecords.length > 0 ? savedRecords : existingConfigRecords
    const records = recordsFromSelection(unique, catalog, existingEntries, fallbackRecords)
    const chosenIds = new Set(records.map(record => record.id))
    const missing = unique.filter(id => !chosenIds.has(id))
    if (missing.length > 0) {
      throw new HubError('INVALID_MODEL', `Unknown model id(s): ${missing.slice(0, 5).join(', ')}`)
    }
    await configState.editor.edit(configState.entry, current => buildNextConfigFromRecords(current, records))
    setSavedState(records)
    return buildState()
  }

  /** Save and validate a new API key. Caller holds the operation queue. */
  async function saveKeyUnlocked(rawKey) {
    if (typeof rawKey !== 'string') throw new HubError('INVALID_KEY', 'API key must be a string')
    const key = rawKey.trim()
    if (key.length < 8 || key.length > 1024 || /[\s\u0000-\u001f\u007f]/.test(key)) {
      throw new HubError('INVALID_KEY', 'API key format is invalid')
    }
    const credentials = ctx.get('credentials')
    if (credentials === undefined || typeof credentials.set !== 'function') {
      throw new HubError('CREDENTIAL_STORE_UNAVAILABLE', 'The Harness credential store is not available in this profile')
    }
    // Validate against the live models endpoint before overwriting the stored key.
    const json = await upstreamJson(`${API_BASE}/models`, key)
    const normalized = normalizeCatalog(json, knownModelIds())
    const configState = readConfigState(ctx)
    let state = getSavedState()
    if (state === null) {
      const derived = recordsFromConfig(configState)
      if (derived.length > 0) {
        state = normalizeSavedState({ version: STATE_VERSION, models: derived })
      } else {
        const allIds = normalized.map(model => model.id)
        const records = recordsFromSelection(allIds, normalized, existingEntriesFromConfig(configState), [])
        state = normalizeSavedState({ version: STATE_VERSION, models: records })
      }
    }
    if (state === null) throw new HubError('EMPTY_SELECTION', 'No chat models are available to initialize OpenCode Go')
    try {
      await credentials.set(CREDENTIAL_REF, key)
    } catch (error) {
      throw new HubError('CREDENTIAL_SAVE_FAILED', `Could not save the OpenCode Go key: ${error instanceof Error ? error.message : String(error)}`, { ref: CREDENTIAL_REF })
    }
    // Commit key-adjacent caches and plugin-owned selection.
    cache.catalog = normalized
    cache.catalogAt = Date.now()
    cache.catalogError = null
    cache.quota = null
    cache.quotaAt = 0
    cache.quotaError = null
    try {
      setSavedState(state.models)
    } catch (error) {
      ctx.logger?.warn?.(`opencode-go-hub: key saved but selection state could not be written: ${error instanceof Error ? error.message : String(error)}`)
    }
    await syncManagedProviderUnlocked()
    try { await ensureQuota(true) } catch { /* error is carried in cache.quotaError */ }
    return buildState()
  }

  /** Remove the stored key; the selected provider config remains until another key is saved. */
  async function clearKeyUnlocked() {
    const credentials = ctx.get('credentials')
    if (credentials === undefined || typeof credentials.unset !== 'function') {
      throw new HubError('CREDENTIAL_STORE_UNAVAILABLE', 'The Harness credential store is not available in this profile')
    }
    try {
      await credentials.unset(CREDENTIAL_REF)
    } catch (error) {
      throw new HubError('CREDENTIAL_CLEAR_FAILED', `Could not clear the OpenCode Go key: ${error instanceof Error ? error.message : String(error)}`, { ref: CREDENTIAL_REF })
    }
    cache.quota = null
    cache.quotaAt = 0
    cache.quotaError = { code: 'MISSING_CREDENTIAL', message: 'OpenCode Go API key is not configured', ref: CREDENTIAL_REF }
    cache.catalogError = { code: 'MISSING_CREDENTIAL', message: 'OpenCode Go API key is not configured', ref: CREDENTIAL_REF }
    return buildState()
  }

  async function handle(req, res) {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const route = url.pathname.startsWith(ROUTE_PREFIX) ? url.pathname.slice(ROUTE_PREFIX.length) || '/' : null
    if (route === null) {
      jsonResponse(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Not found' } })
      return
    }
    try {
      if (route === '/state' && req.method === 'GET') {
        jsonResponse(res, 200, { ok: true, ...(await buildState()) })
        return
      }
      if (route === '/refresh' && req.method === 'POST') {
        await readBody(req).catch(() => '')
        await Promise.allSettled([ensureCatalog(true), ensureQuota(true)])
        jsonResponse(res, 200, { ok: true, ...(await buildState()) })
        return
      }
      if (route === '/apply' && req.method === 'POST') {
        const raw = await readBody(req)
        let body
        try { body = JSON.parse(raw) } catch { throw new HubError('INVALID_JSON', 'Request body must be valid JSON') }
        if (!isPlainObject(body)) throw new HubError('INVALID_ARGUMENT', 'Request body must be an object')
        const state = await runExclusive(() => applySelectionUnlocked(body.selectedIds))
        jsonResponse(res, 200, { ok: true, ...state })
        return
      }
      if (route === '/key' && req.method === 'POST') {
        const raw = await readBody(req)
        let body
        try { body = JSON.parse(raw) } catch { throw new HubError('INVALID_JSON', 'Request body must be valid JSON') }
        if (!isPlainObject(body)) throw new HubError('INVALID_KEY', 'Request body must be an object')
        const state = await runExclusive(() => saveKeyUnlocked(body.apiKey))
        jsonResponse(res, 200, { ok: true, ...state })
        return
      }
      if (route === '/key/clear' && req.method === 'POST') {
        await readBody(req).catch(() => '')
        const state = await runExclusive(() => clearKeyUnlocked())
        jsonResponse(res, 200, { ok: true, ...state })
        return
      }
      jsonResponse(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Unknown OpenCode Go Hub endpoint' } })
    } catch (error) {
      const payload = { ok: false, error: errorPayload(error) }
      const status = error instanceof HubError && ['INVALID_ARGUMENT', 'INVALID_JSON', 'EMPTY_SELECTION', 'INVALID_MODEL', 'DEFAULT_MODEL_REQUIRED', 'BODY_TOO_LARGE', 'INVALID_KEY'].includes(error.code)
        ? 400
        : error instanceof HubError && ['CONFIG_UNAVAILABLE', 'CREDENTIAL_STORE_UNAVAILABLE', 'CATALOG_UNAVAILABLE'].includes(error.code)
          ? 503
          : 500
      ctx.logger?.warn?.(`opencode-go-hub: ${req.method} ${route} failed: ${error instanceof Error ? error.message : String(error)}`)
      jsonResponse(res, status, payload)
    }
  }

  return { handle, scheduleSyncManagedProvider }
}

export function apply(ctx) {
  const hub = createHub(ctx)
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE_PREFIX,
    auth: 'required',
    handler: (req, res) => hub.handle(req, res),
  }), `${HUB}: HTTP routes`)

  // Reconcile the plugin-owned provider on startup and after every profile
  // recomposition, so deleting the provider from the native Models page does
  // not silently break the OpenCode Go service.
  ctx.effect(() => {
    let timer = null
    const schedule = (delay) => {
      if (timer !== null) return
      timer = setTimeout(() => {
        timer = null
        void hub.scheduleSyncManagedProvider()
      }, delay)
      timer.unref?.()
    }
    let off = undefined
    try {
      off = ctx.on('app-boot/config-reload', () => { schedule(250) })
    } catch { /* event unavailable in this composition */ }
    schedule(900)
    return () => {
      if (timer !== null) { clearTimeout(timer); timer = null }
      if (typeof off === 'function') off()
    }
  }, `${HUB}: reconcile managed provider`)
}

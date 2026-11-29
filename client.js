/**
 * Browser half of dsh-important-turns.
 *
 * A turn is the unit. Four entry points, one store:
 * - a star under every finalized reply (assistant action row);
 * - a right-click on that turn's tick on the right-edge turn rail;
 * - a review panel in the right Sidebar (list, note, colour, jump, copy);
 * - Settings → Important turns for how a starred tick looks.
 *
 * Starred turns are marked on the host's own turn rail through a stylesheet
 * scoped to this Session, so the virtual list, its hit areas, its handlers and
 * its fixed pitch stay the host's business. Marks live in browser localStorage,
 * one key per Session, and the appearance preferences are stored once for the
 * whole device.
 */
window.__ModuleLoader__.load({
  id: 'dsh-important-turns',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    // ------------------------------------------------------------ constants ---

    /** Copy namespace of the plugin's own visible text. */
    const NS = 'importantTurns'
    /** Right-column tab kind. */
    const KIND = 'important-turns'
    /** Stable id of the tab type and of the tab's body slot. */
    const TAB_ID = 'dsh-important-turns'
    /** One localStorage key per Session, holding that Session's stars. */
    const STORAGE_PREFIX = 'dsh-important-turns:v1:'
    /** Appearance preferences: one record for this device, not per Session. */
    const PREFS_KEY = 'dsh-important-turns:prefs:v1'
    /** The keys the plugin wrote before it was renamed; read once, copied forward. */
    const LEGACY_STORAGE_PREFIX = 'dsh-turn-stars:v1:'
    const LEGACY_PREFS_KEY = 'dsh-turn-stars:prefs:v1'
    /** In-window change signal for the preferences. */
    const PREFS_EVENT = 'important-turns:prefs'
    /** Most stars one Session keeps; the oldest is dropped past it. */
    const LIMIT = 200
    /** Bounds on paging history back to a turn the transcript has not loaded. */
    const JUMP_BUDGET_MS = 20000
    const JUMP_PAGE_LIMIT = 60
    const JUMP_STALL_LIMIT = 20
    const JUMP_PAGE_DELAY_MS = 280

    /** Marker colours offered in order; a star takes the first unused one.
     *  Mid-dark shades so a 4 px tick keeps at least 3:1 against the light page;
     *  on the dark page they stay legible as well. */
    const PALETTE = ['#d97706', '#dc2626', '#9333ea', '#0891b2', '#16a34a', '#2563eb']
    /** The first palette's hexes, mapped to the shades that keep their contrast. */
    const LEGACY_COLORS = {
      '#f59e0b': '#d97706', '#ef4444': '#dc2626', '#a855f7': '#9333ea',
      '#06b6d4': '#0891b2', '#22c55e': '#16a34a', '#3b82f6': '#2563eb',
    }
    /** The host's own longest tick is 20px wide and 2px tall; a star is longer. */
    const TICK_WIDTH = 20
    const TICK_HEIGHT = 2
    const MARK_HEIGHT = 4
    const RAIL_MIN = 22
    const RAIL_MAX = 28
    const RAIL_DEFAULT = 26
    /** Lengths cycled when the rail is not set to one length. */
    const RAIL_STEPS = [RAIL_MIN, RAIL_MAX, RAIL_MIN + 2, RAIL_MAX - 2]

    const DEFAULT_PREFS = {
      uniformColor: false,
      color: '#d97706',
      uniformLength: true,
      width: RAIL_DEFAULT,
      railMenu: true,
    }

    // ---------------------------------------------------------------- copy ---

    const DICT_EN = {
      'tab.title': 'Important turns',
      'tab.guide.title': 'Important turns',
      'tab.guide.description': 'Star a finished reply or right-click its tick on the turn rail, then colour it, note why it matters, and jump back to it here.',
      'action.mark': 'Star this turn',
      'action.unmark': 'Remove the star',
      'action.unavailable': 'This reply carries no turn to star',
      'action.label': 'Turn star',
      'header.open': 'Show important turns',
      'header.openCount': 'Show important turns ({count})',
      'panel.title': 'Important turns',
      'panel.count': '{count} starred',
      'panel.empty.lead': 'No starred turns yet.',
      'panel.empty.how': 'Star a finished reply with the ☆ on its action row, or right-click a tick on the right-edge turn rail. A starred turn keeps a longer, coloured tick so you can find it again.',
      'panel.turn': 'Turn {turn}',
      'panel.jump': 'Jump',
      'panel.paging': 'Paging…',
      'panel.note': 'Note',
      'panel.editNote': 'Edit note',
      'panel.notePlaceholder': 'Why this turn matters',
      'panel.save': 'Save',
      'panel.cancel': 'Cancel',
      'panel.remove': 'Remove',
      'panel.color': 'Change colour',
      'panel.copy': 'Copy list',
      'panel.clear': 'Clear all',
      'panel.confirmClear': 'Click again to clear',
      'panel.copyHeading': 'Starred turns',
      'panel.railStatus': 'On the rail {hit}/{total} · {rules} rules',
      'note.copied': 'Copied to the clipboard.',
      'note.copyFailed': 'The browser refused the clipboard.',
      'note.colorChanged': 'Marker colour updated.',
      'note.storageFailed': 'Could not save: browser storage refused the write.',
      'note.jumping': 'Paging back to that turn…',
      'note.jumpMissing': 'That turn is not loaded in this conversation, and paging back did not reach it.',
      'rail.heading': 'Important turns',
      'rail.intro': 'How a starred turn looks on the right-edge turn rail. These preferences apply to every conversation on this device.',
      'rail.uniformColor': 'Use one colour',
      'rail.uniformColorHint': 'Otherwise every turn keeps the colour it was starred with.',
      'rail.color': 'Marker colour',
      'rail.uniformLength': 'Use one length',
      'rail.uniformLengthHint': 'Otherwise a starred tick varies between 22 and 28 pixels.',
      'rail.width': 'Marker length',
      'rail.preview': 'Preview',
      'rail.ordinary': 'Unstarred tick',
      'rail.starred': 'Starred tick',
      'rail.menu': 'Right-click on the rail stars a turn',
      'rail.menuHint': 'Turn this off to star turns only from the star under a reply.',
      'rail.failed': 'The browser refused to store this preference.',
    }

    const DICT_ZH = {
      'tab.title': '重要轮次',
      'tab.guide.title': '重要轮次',
      'tab.guide.description': '在助手回复下点星标，或在右侧轮次导航条上右键某一轮；可配色、写备注，并在这里一键跳回。',
      'action.mark': '标记这一轮',
      'action.unmark': '取消标记',
      'action.unavailable': '这条回复没有可标记的轮次',
      'action.label': '重要轮次',
      'header.open': '查看重要轮次',
      'header.openCount': '查看重要轮次（{count}）',
      'panel.title': '重要轮次',
      'panel.count': '已标记 {count} 轮',
      'panel.empty.lead': '还没有标记任何轮次。',
      'panel.empty.how': '在一条已结束的助手回复下点操作行里的 ☆，或在右侧边缘的轮次导航条上右键某一轮。被标记的那一轮会留下更长、带颜色的横线，方便之后一眼找回。',
      'panel.turn': '第 {turn} 轮',
      'panel.jump': '跳转',
      'panel.paging': '翻页中…',
      'panel.note': '备注',
      'panel.editNote': '改备注',
      'panel.notePlaceholder': '这一轮为什么重要',
      'panel.save': '保存',
      'panel.cancel': '取消',
      'panel.remove': '删除',
      'panel.color': '换颜色',
      'panel.copy': '复制清单',
      'panel.clear': '清空',
      'panel.confirmClear': '再点一次清空',
      'panel.copyHeading': '已标记的轮次',
      'panel.railStatus': '导轨标记 {hit}/{total} · 规则 {rules}',
      'note.copied': '已复制到剪贴板。',
      'note.copyFailed': '浏览器拒绝了剪贴板操作。',
      'note.colorChanged': '标记颜色已更新。',
      'note.storageFailed': '保存失败：浏览器存储拒绝了这次写入。',
      'note.jumping': '正在向上翻到那一轮…',
      'note.jumpMissing': '这一轮没有加载在当前对话里，向上翻页也没有找到。',
      'rail.heading': '重要轮次',
      'rail.intro': '被标记的轮次在右侧轮次导航条上长什么样。这些设置对本机所有对话生效。',
      'rail.uniformColor': '统一颜色',
      'rail.uniformColorHint': '关闭时，每一轮保留标记时选的颜色。',
      'rail.color': '标记颜色',
      'rail.uniformLength': '统一长度',
      'rail.uniformLengthHint': '关闭时，被标记的横线在 22 到 28 像素之间变化。',
      'rail.width': '标记长度',
      'rail.preview': '效果预览',
      'rail.ordinary': '普通横线',
      'rail.starred': '已标记横线',
      'rail.menu': '在导航条上右键可标记轮次',
      'rail.menuHint': '关闭后只能用回复下方的星标来标记。',
      'rail.failed': '浏览器拒绝保存这条设置。',
    }

    /** Fill `{name}` placeholders in one copied string. */
    function fill(text, params) {
      let out = String(text == null ? '' : text)
      if (!params) return out
      for (const key of Object.keys(params)) out = out.split('{' + key + '}').join(String(params[key]))
      return out
    }

    // ------------------------------------------------------------- helpers ---

    /** A short enough unique id for one star. */
    function makeId() {
      return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
    }

    /** A stable 32-bit hash, used to vary marker lengths per star. */
    function hashOf(text) {
      let hash = 0
      for (const ch of String(text == null ? '' : text)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
      return hash
    }

    /** The compact stamp a card shows: clock today, date otherwise. */
    function formatStamp(time) {
      if (!Number.isFinite(time)) return ''
      const at = new Date(time)
      const now = new Date()
      const pad = (value) => String(value).padStart(2, '0')
      const clock = pad(at.getHours()) + ':' + pad(at.getMinutes())
      const sameDay = at.getFullYear() === now.getFullYear()
        && at.getMonth() === now.getMonth()
        && at.getDate() === now.getDate()
      if (sameDay) return clock
      const date = pad(at.getMonth() + 1) + '-' + pad(at.getDate())
      return at.getFullYear() === now.getFullYear() ? date + ' ' + clock : at.getFullYear() + '-' + date + ' ' + clock
    }

    /** The first readable line of a reply, short enough for a list row. */
    function titleOf(text) {
      const line = String(text == null ? '' : text).split('\n').map((row) => row.trim()).find((row) => row.length > 0) || ''
      const plain = line.replace(/^[#>*\-\s]+/, '').replace(/[*_`]/g, '').trim() || line.trim()
      return plain.length > 72 ? plain.slice(0, 72) + '…' : plain
    }

    /** Put text on the clipboard; @returns whether the browser accepted it. */
    function copyText(text) {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          return Promise.resolve(navigator.clipboard.writeText(text)).then(() => true, () => false)
        }
      } catch (error) {
        return Promise.resolve(false)
      }
      return Promise.resolve(false)
    }

    /** One transient line of feedback beside a panel's controls. */
    function useNote() {
      const [note, setNote] = React.useState(null)
      const timer = React.useRef(0)
      const stop = () => { if (timer.current) { clearTimeout(timer.current); timer.current = 0 } }
      const show = React.useCallback((text, failed) => {
        setNote({ text, failed: failed === true })
        stop()
        timer.current = setTimeout(() => { setNote(null); timer.current = 0 }, 5000)
      }, [])
      React.useEffect(() => () => { stop() }, [])
      return [note, show]
    }

    // -------------------------------------------------------------- storage ---

    /** Whether one stored record is a star this plugin can read. */
    function isMark(value) {
      return !!value && typeof value === 'object'
        && typeof value.id === 'string'
        && Number.isSafeInteger(value.turn) && value.turn >= 0
    }

    /** The first palette colour this Session is not using yet. */
    function nextColor(rows) {
      const used = new Set(rows.map((row) => row.color))
      const free = PALETTE.find((color) => !used.has(color))
      return free || PALETTE[rows.length % PALETTE.length]
    }

    /**
     * Stars per Session, mirrored into localStorage so a reload keeps them,
     * with a per-Session listener set so a star from the conversation updates
     * the open panel and nothing else.
     */
    function createStore() {
      const cache = new Map()
      const listeners = new Map()
      const keyOf = (sessionId) => STORAGE_PREFIX + String(sessionId)

      /** The rows exactly as stored, validated field by field. */
      function parseRows(raw) {
        if (!raw) return []
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        return parsed.filter(isMark).map((row) => ({
          id: row.id,
          turn: row.turn,
          messageId: typeof row.messageId === 'string' ? row.messageId : null,
          title: typeof row.title === 'string' ? row.title : '',
          note: typeof row.note === 'string' ? row.note : '',
          color: typeof row.color === 'string' ? row.color : '',
          at: Number.isFinite(row.at) ? row.at : 0,
        }))
      }

      /** The rows of one Session, taking stars written before the rename once. */
      function readStored(sessionId) {
        try {
          const raw = window.localStorage.getItem(keyOf(sessionId))
          if (raw) return parseRows(raw)
          // Stars written under the old package name: read them once and copy
          // them forward, so a rename never looks like data loss.
          const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_PREFIX + String(sessionId))
          if (!legacyRaw) return []
          const rows = parseRows(legacyRaw)
          if (rows.length > 0) {
            try { window.localStorage.setItem(keyOf(sessionId), JSON.stringify(rows)) } catch (error) { /* read-only storage */ }
          }
          return rows
        } catch (error) {
          return []
        }
      }

      /** Every star of one Session, each with the colour it wears from now on. */
      function read(sessionId) {
        const rows = readStored(sessionId)
        const used = new Set(rows.filter((row) => row.color).map((row) => row.color))
        return rows.map((row) => {
          if (row.color) {
            const mapped = LEGACY_COLORS[row.color.toLowerCase()]
            return mapped === undefined ? row : { ...row, color: mapped }
          }
          const free = PALETTE.find((color) => !used.has(color))
          const color = free || PALETTE[used.size % PALETTE.length]
          used.add(color)
          return { ...row, color }
        })
      }

      function notify(sessionId) {
        const set = listeners.get(String(sessionId))
        if (!set) return
        for (const listener of Array.from(set)) {
          try { listener() } catch (error) { /* keep the other readers */ }
        }
      }

      /** Whether two stored rows say the same thing. */
      function sameRow(a, b) {
        return a.id === b.id && a.turn === b.turn && a.messageId === b.messageId
          && a.title === b.title && a.note === b.note && a.color === b.color && a.at === b.at
      }

      /** Persist one change, then publish it. A refused write leaves memory on the
       * last good state, so nothing on screen claims a star that was not stored.
       * Rows that did not change keep their previous object identity, so a reader
       * watching one turn is not woken by a change to another. */
      function commit(sessionId, next) {
        const key = String(sessionId)
        const previous = cache.get(key) || []
        const byId = new Map(previous.map((row) => [row.id, row]))
        const merged = next.map((row) => {
          const old = byId.get(row.id)
          return old !== undefined && sameRow(old, row) ? old : row
        })
        try {
          window.localStorage.setItem(keyOf(key), JSON.stringify(merged))
        } catch (error) {
          return false
        }
        cache.set(key, merged)
        notify(key)
        return true
      }

      return {
        entries(sessionId) {
          const key = String(sessionId)
          if (!cache.has(key)) cache.set(key, read(key))
          return cache.get(key)
        },
        subscribe(sessionId, listener) {
          const key = String(sessionId)
          let set = listeners.get(key)
          if (!set) { set = new Set(); listeners.set(key, set) }
          set.add(listener)
          return () => {
            set.delete(listener)
            if (set.size === 0) listeners.delete(key)
          }
        },
        /** Another window wrote this key: drop the cache and re-read. */
        invalidate(storageKey) {
          if (typeof storageKey !== 'string' || !storageKey.startsWith(STORAGE_PREFIX)) return
          const key = storageKey.slice(STORAGE_PREFIX.length)
          cache.delete(key)
          notify(key)
        },
        /** Another window cleared site data: every cached Session is stale. */
        invalidateAll() {
          const keys = new Set([...cache.keys(), ...listeners.keys()])
          cache.clear()
          for (const key of keys) notify(key)
        },
        /** Star or unstar one turn; a turn is the identity, a reply is optional. */
        toggle(sessionId, seed) {
          const fresh = readStored(sessionId)
          const existing = fresh.find((row) => row.turn === seed.turn)
          if (existing) {
            return { marked: false, stored: commit(sessionId, fresh.filter((row) => row.id !== existing.id)) }
          }
          const mark = {
            id: makeId(),
            turn: seed.turn,
            messageId: seed.messageId || null,
            title: seed.title || '',
            note: '',
            color: nextColor(fresh),
            at: Date.now(),
          }
          const stored = commit(sessionId, [mark, ...fresh].slice(0, LIMIT))
          return { marked: true, stored, mark }
        },
        update(sessionId, id, patch) {
          const fresh = readStored(sessionId)
          let changed = false
          const next = fresh.map((row) => {
            if (row.id !== id) return row
            changed = true
            return { ...row, ...patch }
          })
          if (!changed) return true
          return commit(sessionId, next)
        },
        remove(sessionId, id) {
          const fresh = readStored(sessionId)
          if (!fresh.some((row) => row.id === id)) return true
          return commit(sessionId, fresh.filter((row) => row.id !== id))
        },
        clear(sessionId) {
          return commit(sessionId, [])
        },
      }
    }

    /** Appearance preferences: one record for this device. */
    // One cached read and one window-level listener set serve every subscriber:
    // every reply row reads the preferences, and per-row listeners would put two
    // window handlers on each of them.
    let prefsCache = null
    const prefsListeners = new Set()
    let prefsWatching = false

    /** Tell every reader that the stored preferences changed. */
    function notifyPrefs() {
      for (const listener of Array.from(prefsListeners)) {
        try { listener() } catch (error) { /* keep the other readers */ }
      }
    }

    /** This window changed them. */
    function onPrefsEvent() {
      prefsCache = null
      notifyPrefs()
    }

    /** The app's other windows changed them. */
    function onPrefsStorage(event) {
      if (event.key !== null && event.key !== PREFS_KEY && event.key !== LEGACY_PREFS_KEY) return
      prefsCache = null
      notifyPrefs()
    }

    /** Attach the two window listeners once, while anyone reads the record. */
    function watchPrefs(wanted) {
      if (wanted === prefsWatching) return
      prefsWatching = wanted
      const method = wanted ? 'addEventListener' : 'removeEventListener'
      window[method](PREFS_EVENT, onPrefsEvent)
      window[method]('storage', onPrefsStorage)
    }

    /** The stored preference JSON, read once per change. */
    function prefsRaw() {
      if (prefsCache !== null) return prefsCache
      let raw = ''
      try {
        raw = window.localStorage.getItem(PREFS_KEY) || window.localStorage.getItem(LEGACY_PREFS_KEY) || ''
      } catch (error) {
        raw = ''
      }
      prefsCache = raw
      return raw
    }

    /** One preference record with every field of a known type, clamped. */
    function normalizePrefs(value) {
      const prefs = value || {}
      return {
        uniformColor: prefs.uniformColor === true,
        color: /^#[0-9a-f]{6}$/i.test(prefs.color || '') ? String(prefs.color).toLowerCase() : DEFAULT_PREFS.color,
        uniformLength: prefs.uniformLength !== false,
        width: Number.isFinite(prefs.width) ? Math.max(RAIL_MIN, Math.min(RAIL_MAX, Math.round(prefs.width))) : DEFAULT_PREFS.width,
        railMenu: prefs.railMenu !== false,
      }
    }

    function decodePrefs(raw) {
      try { return normalizePrefs(JSON.parse(raw)) } catch (error) { return DEFAULT_PREFS }
    }

    /** Merge one change into the stored preferences; @returns whether it was stored. */
    function writePrefs(change) {
      const next = JSON.stringify(normalizePrefs({ ...decodePrefs(prefsRaw()), ...change }))
      try {
        window.localStorage.setItem(PREFS_KEY, next)
      } catch (error) {
        return false
      }
      prefsCache = next
      try { window.dispatchEvent(new Event(PREFS_EVENT)) } catch (error) { /* no window? nothing to tell */ }
      return true
    }

    /** Subscribe to preference changes here and, through `storage`, elsewhere. */
    function subscribePrefs(fn) {
      prefsListeners.add(fn)
      watchPrefs(true)
      return () => {
        prefsListeners.delete(fn)
        if (prefsListeners.size === 0) watchPrefs(false)
      }
    }

    /** The live appearance preferences of this device. */
    function usePrefs() {
      const raw = React.useSyncExternalStore(subscribePrefs, prefsRaw, prefsRaw)
      return React.useMemo(() => decodePrefs(raw), [raw])
    }

    // ------------------------------------------------------- conversation ---

    /**
     * The conversation's node list, selected from a Chat snapshot. `values()` is
     * the store's cached array: its identity changes exactly when the table is
     * dirty, so a selector on it re-renders on new rows, while a selector on
     * `snapshot.nodes` would never change — that store object lives on.
     */
    function selectNodes(snapshot) {
      try {
        return snapshot && snapshot.nodes && typeof snapshot.nodes.values === 'function'
          ? snapshot.nodes.values()
          : undefined
      } catch (error) {
        return undefined
      }
    }

    /** Finalized assistant rows of one node list, in table order. */
    function finalizedNodes(list) {
      try {
        if (!Array.isArray(list)) return []
        return list.filter((node) => node && node.data && node.data.finalNode)
      } catch (error) {
        return []
      }
    }

    /** Cached per-message and per-turn index of one node list. */
    const nodeIndexes = new WeakMap()

    /**
     * One pass over a conversation's finalized nodes, cached by the list's own
     * identity: every reply row asks for the same message and every panel row for
     * the same turn, so the list is indexed once instead of being rescanned per
     * row. A new list — the store's cached array changes on every change — gets
     * a new index.
     */
    function indexNodes(list) {
      const empty = { byMessage: new Map(), byTurn: new Map() }
      if (!Array.isArray(list) || list.length === 0) return empty
      const cached = nodeIndexes.get(list)
      if (cached !== undefined) return cached
      const byMessage = new Map()
      const byTurn = new Map()
      for (const node of finalizedNodes(list)) {
        const turn = turnOfNode(node)
        if (turn === null) continue
        if (!byTurn.has(turn)) byTurn.set(turn, node)
        const finalNode = node.data.finalNode
        const id = finalNode && typeof finalNode.messageId === 'string' ? finalNode.messageId : ''
        if (id !== '') byMessage.set(id, node)
      }
      const index = { byMessage, byTurn }
      nodeIndexes.set(list, index)
      return index
    }

    /** The conversation's own row for one finalized message, or null. */
    function nodeForMessage(list, messageId) {
      if (typeof messageId !== 'string' || messageId === '') return null
      const node = indexNodes(list).byMessage.get(messageId)
      return node === undefined ? null : node
    }

    /** The conversation's first finalized row of one turn, or null. */
    function nodeForTurn(list, turn) {
      const node = indexNodes(list).byTurn.get(turn)
      return node === undefined ? null : node
    }

    /** The turn a finalized message sits on, or null when the table cannot say. */
    function turnOfNode(node) {
      if (!node || !node.data) return null
      return Number.isSafeInteger(node.data.turn) && node.data.turn >= 0 ? node.data.turn : null
    }

    /** The readable text of one finalized reply. */
    function replyText(node) {
      if (!node || !node.data || !node.data.finalNode) return ''
      const blocks = Array.isArray(node.data.finalNode.blocks) ? node.data.finalNode.blocks : []
      return blocks
        .filter((block) => block && block.kind === 'text' && typeof block.text === 'string')
        .map((block) => block.text)
        .join('\n\n')
        .trim()
    }

    // --------------------------------------------------------------- rail ---

    /** One attribute value, quoted and escaped for a selector. */
    function cssAttr(value) {
      const text = String(value)
      try {
        if (window.CSS && typeof window.CSS.escape === 'function') return '"' + window.CSS.escape(text) + '"'
      } catch (error) { /* fall through to the plain escaper */ }
      return '"' + text.replace(/["\\]/g, '\\$&') + '"'
    }

    /** The rail of exactly one conversation. */
    function railScope(sessionId) {
      return '[data-conversation-session=' + cssAttr(sessionId) + '] nav'
    }

    /**
     * How the host spells "turn N" on the rail: each mark's aria-label is a
     * template with its own number filled in. Read from the marks on screen, so
     * the rules never depend on this plugin's copy of the chat dictionary.
     */
    function railLabelTemplates(scope) {
      let marks = []
      try { marks = document.querySelectorAll(scope + ' button[data-index][aria-label]') } catch (error) { marks = [] }
      // The rail may be mounted outside the Session container: learn the
      // spellings from any rail on screen before giving up.
      if (marks.length === 0) {
        try { marks = document.querySelectorAll('nav button[data-index][aria-label]') } catch (error) { marks = [] }
      }
      const seen = new Map()
      for (const mark of marks) {
        const label = mark.getAttribute('aria-label') || ''
        const runs = label.match(/\d+/g)
        if (!runs || runs.length !== 1) continue
        const at = label.indexOf(runs[0])
        seen.set(label.slice(0, at) + '\u0000' + label.slice(at + runs[0].length), [label.slice(0, at), label.slice(at + runs[0].length)])
      }
      return Array.from(seen.values())
    }

    /**
     * The selectors that point at one turn's mark: the spellings learned from
     * the painted rail plus the chat dictionary's own two labels. Every spelling
     * is emitted twice — scoped to the Session's container and unscoped — so a
     * host that renders the rail outside that container still matches.
     */
    function railTargets(scope, templates, turn, chatT) {
      const out = []
      const add = (selector) => { if (!out.includes(selector)) out.push(selector) }
      const spell = (label) => {
        const attribute = ' button[data-index][aria-label=' + cssAttr(label) + ']'
        add(scope + attribute)
        add('nav' + attribute)
      }
      for (const [prefix, suffix] of templates) spell(prefix + turn + suffix)
      if (typeof chatT === 'function') {
        for (const key of ['chat.turnNavigation.jump', 'chat.turnNavigation.jumpLoad']) {
          let label = ''
          try { label = chatT(key, { turn }) } catch (error) { label = '' }
          if (typeof label === 'string' && label !== '' && label.indexOf('chat.') !== 0) spell(label)
        }
      }
      return out
    }

    /** The length one star's tick is drawn at. */
    function railWidth(prefs, mark) {
      return prefs.uniformLength ? prefs.width : (RAIL_STEPS[hashOf(mark.id) % RAIL_STEPS.length] || prefs.width)
    }

    /**
     * The stylesheet that colours this Session's starred turns on the host rail.
     * Each rule styles the mark's existing tick, never its hit area, its
     * handlers or its virtual-list position.
     */
    function railRules(sessionId, rows, chatT, prefs) {
      const scope = railScope(sessionId)
      const templates = railLabelTemplates(scope)
      const rules = []
      for (const mark of rows) {
        const targets = railTargets(scope, templates, mark.turn, chatT)
        if (targets.length === 0) continue
        const match = ':is(' + targets.join(',') + ')'
        const width = railWidth(prefs, mark)
        const color = prefs.uniformColor ? prefs.color : mark.color
        rules.push(match + '::before{width:' + width + 'px;height:' + MARK_HEIGHT + 'px;border-radius:4px;'
          + 'transform:translateY(-50%);background:' + color + ';opacity:1;'
          // A faint halo of the same colour makes the longer tick read as a
          // highlight at a glance instead of a slightly thicker grey line.
          + 'box-shadow:0 0 6px 0 ' + color + '66}')
        // A starred turn that is also the current one keeps the host's "you are
        // here" cue: the fill is the star's, the ring marks the active turn.
        rules.push(match + '[aria-current="true"]::before{box-shadow:0 0 0 1px var(--dsw-alias-label-primary,currentColor)}')
      }
      return rules.join('\n')
    }

    /** The one head-level stylesheet that colours starred turns. */
    let railStyleElement = null

    /**
     * Publish the rail rules into the document head. A head-level sheet applies
     * wherever the rail is mounted, so the marker does not depend on which slot
     * happens to be on screen when the rules are built.
     */
    function publishRailRules(css) {
      if (typeof document === 'undefined') return
      if (railStyleElement === null || !railStyleElement.isConnected) {
        railStyleElement = document.createElement('style')
        railStyleElement.dataset.plugin = 'important-turns:rail'
        document.head.append(railStyleElement)
      }
      if (railStyleElement.textContent !== css) railStyleElement.textContent = css
    }

    /** Ask the host's rail to jump to one turn by clicking that turn's mark.
     *  The rail is a virtual list: only the marks in view are in the DOM, and a
     *  conversation with one turn has no rail at all, so this is one route among
     *  three and never the only one. */
    function railJump(sessionId, turn, chatT) {
      const scope = railScope(sessionId)
      const targets = railTargets(scope, railLabelTemplates(scope), turn, chatT)
      for (const selector of targets) {
        let element = null
        try { element = document.querySelector(selector) } catch (error) { element = null }
        if (element !== null && typeof element.click === 'function') {
          try { element.click(); return true } catch (error) { /* try the next spelling */ }
        }
      }
      return false
    }

    /** The chat's anchor key for one turn's first loaded row, or ''. */
    function anchorKeyOfTurn(list, turn) {
      if (!Array.isArray(list)) return ''
      for (const node of list) {
        if (!node || !node.data || node.data.turn !== turn) continue
        return typeof node.key === 'string' ? node.key : ''
      }
      return ''
    }

    /** Ring the row a jump landed on, so the landing point is visible. */
    function flashRow(row) {
      if (row === null || row === undefined || !row.classList) return
      const landed = 'ts-landed'
      try {
        row.classList.remove(landed)
        // Restart the animation when the same row is jumped to twice.
        void row.offsetWidth
        row.classList.add(landed)
        setTimeout(() => { try { row.classList.remove(landed) } catch (error) { /* row gone */ } }, 1800)
      } catch (error) { /* a row without a class list */ }
    }

    /** Scroll the transcript to one row the chat marks with an anchor key.
     *  Scoped to the Session's own container first, so another mounted
     *  conversation cannot supply the row, with an unscoped retry for an embedder
     *  that renders the chat outside that container.
     *  @returns the row it scrolled to, or null. */
    function scrollToAnchor(sessionId, key) {
      if (typeof key !== 'string' || key === '') return null
      const attr = '[data-chat-anchor-key="' + key.replace(/["\\]/g, '\\$&') + '"]'
      const scopes = ['[data-conversation-session=' + cssAttr(sessionId) + '] ', '']
      for (const prefix of scopes) {
        let row = null
        try { row = document.querySelector(prefix + attr) } catch (error) { row = null }
        if (row === null || typeof row.scrollIntoView !== 'function') continue
        try {
          // A row far outside the viewport is jumped to instantly: a smooth
          // animation across several screens reads as a slow scroll, not a jump.
          const rect = row.getBoundingClientRect()
          const far = rect.bottom < 0 || rect.top > window.innerHeight * 1.5
          row.scrollIntoView({ block: 'center', inline: 'nearest', behavior: far ? 'instant' : 'smooth' })
          return row
        } catch (error) { /* try the next scope */ }
      }
      return null
    }

    /** Jump to one turn whose rows are already loaded; @returns whether it did. */
    function scrollToTurn(sessionId, list, turn) {
      const row = scrollToAnchor(sessionId, anchorKeyOfTurn(list, turn))
      if (row === null) return false
      flashRow(row)
      return true
    }

    /**
     * The chat's own "load older" control of this Session, while it is still
     * clickable. Paging through it is what reaches a turn the transcript has not
     * loaded yet.
     */
    function olderButton(sessionId) {
      const selector = ' [data-chat-history] button:not([disabled])'
      const scopes = ['[data-conversation-session=' + cssAttr(sessionId) + ']', '']
      for (const scope of scopes) {
        try {
          const button = document.querySelector(scope + selector)
          if (button !== null) return button
        } catch (error) { /* try the next scope */ }
      }
      return null
    }

    /**
     * One catch-up frame for a rail whose painted DOM (and chat locale) were not
     * there on the first render: with stars to spell but no rule set yet, ask for
     * one more render, in which the rules read the live rail. A later revision,
     * such as the conversation loading more rows, gets its own attempt.
     */
    function useRailRebuild(rules, rows, revision) {
      const [, setRebuild] = React.useState(0)
      const askedFor = React.useRef(-1)
      React.useEffect(() => {
        if (rules !== '' || rows.length === 0) return undefined
        if (askedFor.current === revision) return undefined
        askedFor.current = revision
        let frame = 0
        try { frame = window.requestAnimationFrame(() => setRebuild((value) => value + 1)) } catch (error) { frame = 0 }
        return () => { if (frame) try { window.cancelAnimationFrame(frame) } catch (error) { /* already gone */ } }
      }, [rules, rows.length, revision])
      return undefined
    }

    // -------------------------------------------------------------- artwork ---

    /** A five-point star: outlined when unstarred, filled when starred. */
    function StarGlyph(props) {
      const size = props.size || 16
      const path = 'M12 2.8l2.86 5.79 6.39.93-4.62 4.5 1.09 6.36L12 17.38l-5.72 3-1.09-6.36L.57 9.52l6.39-.93z'
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block' },
      }, h('path', {
        d: path,
        fill: props.filled ? 'currentColor' : 'none',
        stroke: 'currentColor',
        strokeWidth: props.filled ? 0 : 1.7,
        strokeLinejoin: 'round',
      }))
    }

    /** The tab's guide card icon: a rail of ticks with one long starred tick. */
    function RailGlyph(props) {
      const size = props.size || 20
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block' },
      },
      h('rect', { x: 4, y: 5, width: 9, height: 2, rx: 1, fill: 'currentColor', opacity: 0.55 }),
      h('rect', { x: 4, y: 11, width: 16, height: 2.6, rx: 1.3, fill: 'currentColor' }),
      h('rect', { x: 4, y: 18, width: 9, height: 2, rx: 1, fill: 'currentColor', opacity: 0.55 }))
    }

    // ----------------------------------------------------------- components ---

    /** Stand-in for a slot that does not supply the Chat hook: no data, no state. */
    function NO_CHAT_HOOK() { return undefined }

    /** The star under one finalized reply: it stars that whole turn. */
    function ActionStar(props) {
      const t = props.t
      const prefs = usePrefs()
      const useChat = props.useChat || NO_CHAT_HOOK
      const nodeList = useChat(selectNodes)
      const node = nodeForMessage(nodeList, props.messageId)
      const turn = turnOfNode(node)
      // One turn's star, not the whole list: a star elsewhere leaves this row alone.
      const mark = useTurnMark(props.sessionId, turn)
      const canStar = turn !== null
      const label = canStar ? (mark ? t('action.unmark') : t('action.mark')) : t('action.unavailable')
      const color = mark ? (prefs.uniformColor ? prefs.color : mark.color) : undefined
      const [failure, setFailure] = React.useState('')

      React.useEffect(() => {
        if (failure === '') return undefined
        const timer = setTimeout(() => { setFailure('') }, 5000)
        return () => { clearTimeout(timer) }
      }, [failure])

      const onClick = () => {
        if (!canStar) return
        const result = store.toggle(props.sessionId, {
          turn,
          messageId: props.messageId,
          title: titleOf(replyText(node)),
        })
        // A refused write leaves the star unchanged; say so instead of implying
        // a star that would be gone after a reload.
        if (result.stored === false) setFailure(t('note.storageFailed'))
      }

      return h('span', { className: 'ts-action-wrap' },
        h('button', {
          type: 'button',
          className: 'ts-action',
          'aria-pressed': mark ? 'true' : 'false',
          'aria-label': label,
          title: label,
          disabled: !canStar,
          onClick,
          style: color ? { color } : undefined,
        }, h(StarGlyph, { size: 16, filled: mark !== undefined })),
        h('span', { className: 'ts-sr', role: 'status', 'aria-live': 'polite' }, failure))
    }

    /**
     * The Session header entry: it keeps the rail rules alive whenever the
     * conversation is open and opens the review panel.
     */
    function HeaderEntry(props) {
      const t = props.t
      const rows = useMarks(props.sessionId)
      const prefs = usePrefs()
      const useChat = props.useChat || NO_CHAT_HOOK
      const nodeList = useChat(selectNodes)
      const revision = Array.isArray(nodeList) ? nodeList.length : 0
      const rules = railRules(props.sessionId, rows, props.chatT, prefs)
      useRailRebuild(rules, rows, revision)
      // The rail's colours are a head-level sheet: it applies no matter where
      // the rail is mounted, and the panel publishes the same sheet too.
      React.useEffect(() => { publishRailRules(rules) }, [rules])
      const label = rows.length > 0 ? fill(t('header.openCount'), { count: rows.length }) : t('header.open')
      const failureSource = React.useSyncExternalStore(subscribeFailure, failureSnapshot, failureSnapshot)
      const [failure, setFailure] = React.useState('')
      React.useEffect(() => {
        if (failureSource === 0) return undefined
        setFailure(failureText)
        const timer = setTimeout(() => { setFailure('') }, 5000)
        return () => { clearTimeout(timer) }
      }, [failureSource])
      return h(React.Fragment, null,
        h('span', { className: 'ts-sr', role: 'status', 'aria-live': 'polite' }, failure),
        h('button', {
          type: 'button',
          className: 'ts-action',
          'aria-label': label,
          title: label,
          onClick: () => { props.openPanel() },
          style: rows.length > 0 ? { color: prefs.uniformColor ? prefs.color : PALETTE[0] } : undefined,
        }, h(StarGlyph, { size: 16, filled: rows.length > 0 })))
    }

    /** The right-column tab: every star of this Session, with its controls. */
    function StarsPanel(props) {
      const t = props.t
      const sessionId = props.sessionId
      const rows = useMarks(sessionId)
      const prefs = usePrefs()
      const useChat = props.useChat || NO_CHAT_HOOK
      const nodeList = useChat(selectNodes)
      const [note, showNote] = useNote()
      const [editing, setEditing] = React.useState(null)
      const [draft, setDraft] = React.useState('')
      // Unsaved text is kept per card, so opening another card's note to look at
      // it never throws away what was written here.
      const [drafts, setDrafts] = React.useState({})
      const [confirmClear, setConfirmClear] = React.useState(false)
      const clearTimer = React.useRef(0)

      React.useEffect(() => () => { if (clearTimer.current) clearTimeout(clearTimer.current) }, [])

      // The jump walk pages history outside React, so it reads the latest node
      // list through a ref instead of the one captured by this render.
      const nodeListRef = React.useRef(nodeList)
      React.useEffect(() => { nodeListRef.current = nodeList }, [nodeList])
      const walkTimer = React.useRef(0)
      const [walkingTurn, setWalkingTurn] = React.useState(null)
      // A walk belongs to one conversation: switching Sessions abandons it.
      React.useEffect(() => () => {
        if (walkTimer.current) { clearTimeout(walkTimer.current); walkTimer.current = 0 }
        setWalkingTurn(null)
      }, [sessionId])

      const sorted = React.useMemo(
        () => rows.slice().sort((a, b) => a.turn - b.turn),
        [rows],
      )

      /** A reply opener per turn, only for stars that did not capture one. */
      const titlesByTurn = React.useMemo(() => {
        const out = new Map()
        const wanted = new Set(rows.filter((row) => !row.title).map((row) => row.turn))
        // Every star normally carries its own opener, so the usual cost of a
        // streaming conversation re-render is this empty set and no scan.
        if (wanted.size === 0) return out
        for (const node of finalizedNodes(nodeList)) {
          const turn = turnOfNode(node)
          if (turn === null || !wanted.has(turn) || out.has(turn)) continue
          const text = titleOf(replyText(node))
          if (text !== '') out.set(turn, text)
        }
        return out
      }, [nodeList, rows])

      /** What a card calls this turn: the loaded reply if there is one, else the
       * opener captured when the turn was starred. */
      const titleFor = (mark) => (titlesByTurn.get(mark.turn) || mark.title || '')

      // The panel keeps the rail sheet alive even when the header entry is not
      // mounted, and reports how many stars currently land on a painted tick.
      const nodeCount = Array.isArray(nodeList) ? nodeList.length : 0
      const rules = React.useMemo(
        () => railRules(sessionId, rows, props.chatT, prefs),
        [sessionId, rows, prefs, props.chatT, nodeCount],
      )
      React.useEffect(() => { publishRailRules(rules) }, [rules])
      const railStatus = React.useMemo(() => {
        if (rows.length === 0) return null
        const scope = railScope(sessionId)
        const templates = railLabelTemplates(scope)
        let hits = 0
        for (const mark of rows) {
          const targets = railTargets(scope, templates, mark.turn, props.chatT)
          let found = false
          for (const selector of targets) {
            try { if (document.querySelector(selector) !== null) { found = true; break } } catch (error) { /* bad selector */ }
          }
          if (found) hits += 1
        }
        return { hits, total: rows.length }
      }, [rows, sessionId, props.chatT])

      /** Colour the dot shows: the mark's own, or the device-wide one. */
      const dotColor = (mark) => (prefs.uniformColor ? prefs.color : mark.color)

      /**
       * Jump back to one turn. Three routes, cheapest first: the turn's own row
       * in the loaded transcript, the host's rail mark when it happens to be
       * painted (the rail is virtualised and also absent under two turns), and
       * finally paging the chat's history until the turn is loaded.
       */
      const jump = (mark) => {
        if (scrollToTurn(sessionId, nodeListRef.current, mark.turn)) return
        if (railJump(sessionId, mark.turn, props.chatT)) return
        walkToTurn(mark.turn)
      }

      /**
       * Page older history through the chat's own control until the turn shows
       * up, then scroll to it. Bounded by time, page count and a stall counter,
       * so a turn that is not in this conversation ends with a message rather
       * than an endless loop.
       */
      const walkToTurn = (turn) => {
        // A second click retargets the walk instead of stacking another one.
        if (walkTimer.current) { clearTimeout(walkTimer.current); walkTimer.current = 0 }
        setWalkingTurn(turn)
        showNote(t('note.jumping'), false)
        const deadline = Date.now() + JUMP_BUDGET_MS
        let pages = 0
        let seen = -1
        let stalls = 0
        const stop = (found) => {
          if (walkTimer.current) { clearTimeout(walkTimer.current); walkTimer.current = 0 }
          setWalkingTurn(null)
          // The scroll is the confirmation; a failed walk explains itself.
          if (!found) showNote(t('note.jumpMissing'), true)
          else showNote('', false)
        }
        const step = () => {
          if (scrollToTurn(sessionId, nodeListRef.current, turn)) { stop(true); return }
          const count = Array.isArray(nodeListRef.current) ? nodeListRef.current.length : 0
          if (count === seen) stalls += 1
          else { stalls = 0; seen = count }
          const button = olderButton(sessionId)
          if (button === null || Date.now() > deadline || pages >= JUMP_PAGE_LIMIT || stalls >= JUMP_STALL_LIMIT) {
            stop(false)
            return
          }
          button.click()
          pages += 1
          walkTimer.current = setTimeout(step, JUMP_PAGE_DELAY_MS)
        }
        step()
      }

      /** Cycle one star through the palette. */
      const cycleColor = (mark) => {
        const at = PALETTE.indexOf(mark.color)
        const color = PALETTE[(at + 1) % PALETTE.length]
        if (!store.update(sessionId, mark.id, { color })) showNote(t('note.storageFailed'), true)
        else showNote(t('note.colorChanged'), false)
      }

      /** Open one card's note editor, keeping any other card's unsaved text. */
      const startEdit = (mark) => {
        if (editing !== null && editing !== mark.id) {
          setDrafts((previous) => ({ ...previous, [editing]: draft }))
        }
        const kept = drafts[mark.id]
        setEditing(mark.id)
        setDraft(kept !== undefined ? kept : (mark.note || ''))
      }

      /** Close the editor and drop what this card had unsaved. */
      const cancelEdit = (id) => {
        setDrafts((previous) => {
          if (previous[id] === undefined) return previous
          const next = { ...previous }
          delete next[id]
          return next
        })
        setEditing(null)
        setDraft('')
      }

      const saveNote = (mark) => {
        if (!store.update(sessionId, mark.id, { note: draft.trim() })) {
          showNote(t('note.storageFailed'), true)
          return
        }
        cancelEdit(mark.id)
      }

      const copyList = () => {
        const lines = ['## ' + t('panel.copyHeading'), '']
        for (const mark of sorted) {
          const head = '- ' + fill(t('panel.turn'), { turn: mark.turn })
          const parts = [head]
          if (mark.note) parts.push(' — ' + mark.note)
          const title = titleFor(mark)
          if (title) parts.push(' · ' + title)
          lines.push(parts.join(''))
        }
        copyText(lines.join('\n')).then((ok) => showNote(ok ? t('note.copied') : t('note.copyFailed'), !ok))
      }

      const clearAll = () => {
        if (!confirmClear) {
          setConfirmClear(true)
          if (clearTimer.current) clearTimeout(clearTimer.current)
          clearTimer.current = setTimeout(() => { setConfirmClear(false); clearTimer.current = 0 }, 4000)
          return
        }
        if (clearTimer.current) { clearTimeout(clearTimer.current); clearTimer.current = 0 }
        setConfirmClear(false)
        setEditing(null)
        if (!store.clear(sessionId)) showNote(t('note.storageFailed'), true)
      }

      const card = (mark) => {
        const editingThis = editing === mark.id
        const opener = titleFor(mark)
        return h('div', { className: 'ts-card', key: mark.id },
          h('div', { className: 'ts-card-head' },
            h('button', {
              type: 'button',
              className: 'ts-dot',
              style: { background: dotColor(mark) },
              'aria-label': t('panel.color'),
              title: t('panel.color'),
              onClick: () => { cycleColor(mark) },
            }),
            h('span', { className: 'ts-turn' }, fill(t('panel.turn'), { turn: mark.turn })),
            h('span', { className: 'ts-meta' }, formatStamp(mark.at)),
          ),
          opener ? h('div', { className: 'ts-line', title: opener }, opener) : null,
          editingThis
            ? h('div', { className: 'ts-edit' },
              h('textarea', {
                className: 'ts-input',
                rows: 2,
                value: draft,
                placeholder: t('panel.notePlaceholder'),
                spellCheck: false,
                onChange: (event) => { setDraft(event.target.value) },
              }),
              h('div', { className: 'ts-actions' },
                h('button', { type: 'button', className: 'ts-btn ts-btn-strong', onClick: () => { saveNote(mark) } }, t('panel.save')),
                h('button', {
                  type: 'button', className: 'ts-btn',
                  onClick: () => { cancelEdit(mark.id) },
                }, t('panel.cancel')),
              ),
            )
            : mark.note ? h('div', { className: 'ts-note' }, mark.note) : null,
          h('div', { className: 'ts-actions' },
            h('button', {
              type: 'button',
              className: 'ts-btn',
              disabled: walkingTurn === mark.turn,
              onClick: () => { jump(mark) },
            }, walkingTurn === mark.turn ? t('panel.paging') : t('panel.jump')),
            h('button', {
              type: 'button', className: 'ts-btn',
              onClick: () => {
                if (editingThis) { cancelEdit(mark.id); return }
                startEdit(mark)
              },
            }, editingThis ? t('panel.cancel') : (mark.note ? t('panel.editNote') : t('panel.note'))),
            h('span', { className: 'ts-spacer' }),
            h('button', {
              type: 'button', className: 'ts-btn ts-btn-danger',
              onClick: () => { if (!store.remove(sessionId, mark.id)) showNote(t('note.storageFailed'), true) },
            }, t('panel.remove')),
          ),
        )
      }

      return h('div', { className: 'ts-panel' },
        h('div', { className: 'ts-panel-head' },
          h(RailGlyph, { size: 18 }),
          h('span', { className: 'ts-panel-title' }, t('panel.title')),
          h('span', { className: 'ts-panel-count' }, fill(t('panel.count'), { count: sorted.length })),
          h('span', { className: 'ts-spacer' }),
          sorted.length > 0 ? h('button', { type: 'button', className: 'ts-btn', onClick: copyList }, t('panel.copy')) : null,
          sorted.length > 0
            ? h('button', { type: 'button', className: 'ts-btn ts-btn-danger', onClick: clearAll }, confirmClear ? t('panel.confirmClear') : t('panel.clear'))
            : null,
        ),
        sorted.length === 0
          ? h('div', { className: 'ts-empty' },
            h('p', { className: 'ts-empty-lead' }, t('panel.empty.lead')),
            h('p', null, t('panel.empty.how')),
          )
          : h('div', { className: 'ts-panel-body' }, ...sorted.map(card)),
        railStatus
          ? h('div', { className: 'ts-rail-status' }, fill(t('panel.railStatus'), { hit: railStatus.hits, total: railStatus.total, rules: rules === '' ? 0 : rules.split('\n').length }))
          : null,
        // Kept mounted: a live region that appears together with its text is not
        // announced by most screen readers.
        h('div', {
          className: 'ts-note-line' + (note && note.failed ? ' ts-note-line-error' : ''),
          role: 'status',
          'aria-live': 'polite',
        }, note ? note.text : ''),
      )
    }

    /** Settings → Important turns: the marker's colour and length, and the gesture. */
    function RailSettings(props) {
      const t = props.t
      const prefs = usePrefs()
      const [failed, setFailed] = React.useState(false)
      const set = (patch) => setFailed(!writePrefs(patch))

      const rowStyle = {
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
        padding: '14px 0', borderBottom: '1px solid var(--dsw-alias-border-l2, #8884)',
      }
      const hintStyle = { display: 'block', fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginTop: 4, fontWeight: 400 }
      const row = (title, detail, control) => h('label', { style: rowStyle },
        h('span', null, h('strong', { style: { fontWeight: 500 } }, t(title)), detail ? h('small', { style: hintStyle }, t(detail)) : null),
        control)
      const toggle = (key, title, detail) => row(title, detail, h('input', {
        type: 'checkbox', role: 'switch', className: 'ts-switch', name: key,
        checked: prefs[key], 'aria-label': t(title),
        onChange: (event) => { set({ [key]: event.target.checked }) },
      }))
      const tick = (width, color, height) => h('i', {
        'aria-hidden': true,
        style: { display: 'inline-block', flex: 'none', width: width, height: height, background: color, borderRadius: 4 },
      })
      const demo = (title, marks) => h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 } },
        h('span', null, t(title)),
        h('span', { style: { display: 'grid', justifyItems: 'end', gap: 6, width: 32 } }, ...marks))

      return h('section', { className: 'ts-settings' },
        h('p', { style: { ...hintStyle, marginBottom: 12 } }, t('rail.intro')),
        toggle('uniformColor', 'rail.uniformColor', 'rail.uniformColorHint'),
        prefs.uniformColor
          ? row('rail.color', null, h('input', {
            type: 'color', name: 'color', value: prefs.color, 'aria-label': t('rail.color'),
            onChange: (event) => { set({ color: event.target.value }) },
          }))
          : null,
        toggle('uniformLength', 'rail.uniformLength', 'rail.uniformLengthHint'),
        prefs.uniformLength
          ? row('rail.width', null, h('span', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            h('input', {
              type: 'range', name: 'width', min: RAIL_MIN, max: RAIL_MAX, step: 1, value: prefs.width,
              'aria-label': t('rail.width'),
              onChange: (event) => { set({ width: Number(event.target.value) }) },
            }),
            h('output', null, prefs.width + ' px')))
          : null,
        toggle('railMenu', 'rail.menu', 'rail.menuHint'),
        h('div', { className: 'ts-preview' },
          h('strong', { style: { fontWeight: 600 } }, t('rail.preview')),
          demo('rail.ordinary', [tick(TICK_WIDTH, 'var(--dsw-alias-label-secondary, #888)', TICK_HEIGHT)]),
          demo('rail.starred', [0, 1, 2, 3].map((index) => tick(
            prefs.uniformLength ? prefs.width : RAIL_STEPS[index % RAIL_STEPS.length],
            prefs.uniformColor ? prefs.color : PALETTE[index % PALETTE.length],
            MARK_HEIGHT)))
        ),
        failed ? h('p', { role: 'alert', style: { color: 'var(--dsw-alias-state-error, #e5484d)', fontSize: 12 } }, t('rail.failed')) : null,
      )
    }

    // ---------------------------------------------------------------- style ---

    const CSS = `
.ts-action-wrap{position:relative;display:inline-flex;align-items:center}
.ts-action{display:inline-flex;align-items:center;justify-content:center;width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px));padding:0;border:none;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;line-height:0}
.ts-action:hover{background:var(--dsw-alias-bg-layer-2,#8881);color:var(--dsw-alias-label-primary)}
.ts-action:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#1875e2);outline-offset:2px}
.ts-action:disabled{opacity:.45;cursor:default}
.ts-action:disabled:hover{background:transparent;color:var(--dsw-alias-label-tertiary)}
.ts-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.ts-panel{display:flex;flex-direction:column;height:100%;min-height:0;color:var(--dsw-alias-label-primary);font-size:13px}
.ts-panel-head{display:flex;align-items:center;gap:8px;padding:12px 14px 8px;flex:none;color:var(--dsw-alias-label-secondary)}
.ts-panel-title{font-weight:600;font-size:14px;color:var(--dsw-alias-label-primary)}
.ts-panel-count{font-size:12px;color:var(--dsw-alias-label-secondary)}
.ts-spacer{flex:1 1 auto}
.ts-panel-body{flex:1 1 auto;min-height:0;overflow:auto;padding:0 12px 12px;display:flex;flex-direction:column;gap:8px}
.ts-card{border:1px solid var(--dsw-alias-border-l2,#8884);border-radius:var(--dsw-radius-lg,10px);padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.ts-card-head{display:flex;align-items:center;gap:8px}
.ts-dot{width:10px;height:10px;flex:none;border:none;border-radius:50%;padding:0;cursor:pointer;box-shadow:0 0 0 1px var(--dsw-alias-border-l2,#8884)}
.ts-dot:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#1875e2);outline-offset:2px}
.ts-turn{font-weight:600;font-size:12px;font-variant-numeric:tabular-nums}
.ts-meta{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.ts-line{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ts-note{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2,#8881);border-radius:var(--dsw-radius-md,8px);padding:6px 8px;white-space:pre-wrap}
.ts-edit{display:flex;flex-direction:column;gap:6px}
.ts-input{width:100%;box-sizing:border-box;resize:vertical;min-height:52px;font:inherit;font-size:12px;line-height:1.6;padding:6px 8px;border-radius:var(--dsw-radius-md,8px);border:1px solid var(--dsw-alias-border-l2,#8884);background:transparent;color:inherit}
.ts-input:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#1875e2);outline-offset:1px}
.ts-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ts-btn{font:inherit;font-size:12px;line-height:20px;height:24px;padding:0 8px;border-radius:var(--dsw-radius-sm,6px);border:1px solid var(--dsw-alias-border-l2,#8884);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.ts-btn:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2,#8881)}
.ts-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#1875e2);outline-offset:2px}
.ts-btn-strong{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-secondary,#888)}
.ts-btn:disabled{opacity:.55;cursor:default}
.ts-btn:disabled:hover{color:var(--dsw-alias-label-secondary);background:transparent}
.ts-btn-danger:hover{color:var(--dsw-alias-state-error,#e5484d);border-color:var(--dsw-alias-state-error,#e5484d)}
.ts-empty{padding:18px 16px;font-size:12px;line-height:1.8;color:var(--dsw-alias-label-secondary);display:flex;flex-direction:column;gap:8px}
.ts-empty-lead{margin:0;font-size:13px;color:var(--dsw-alias-label-primary)}
.ts-note-line{padding:8px 14px 12px;font-size:12px;color:var(--dsw-alias-label-secondary);flex:none}
.ts-note-line:empty{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ts-note-line-error{color:var(--dsw-alias-state-error,#e5484d)}
.ts-rail-status{padding:2px 14px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary);flex:none;font-variant-numeric:tabular-nums}
.ts-settings{max-width:600px;padding:8px 12px;color:var(--dsw-alias-label-primary);font-size:13px}
.ts-switch{appearance:none;-webkit-appearance:none;position:relative;display:inline-block;flex:0 0 36px;width:36px;height:20px;box-sizing:border-box;margin:0;padding:0;border:1px solid var(--dsw-alias-border-l2,#c9ced8);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2,#e9ecf2);cursor:pointer;transition:background-color 140ms ease}
.ts-switch::before{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:5px;background:var(--dsw-alias-label-secondary,#61666b);transition:transform 140ms ease,background-color 140ms ease}
.ts-switch:checked{background:var(--dsw-alias-brand-primary,#565d68);border-color:var(--dsw-alias-brand-primary,#565d68)}
.ts-switch:checked::before{transform:translateX(16px);background:var(--dsw-alias-bg-base,#f7f8fa)}
.ts-switch:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#1875e2);outline-offset:3px}
.ts-preview{margin-top:18px;padding:14px;border:1px solid var(--dsw-alias-border-l2,#8884);border-radius:var(--dsw-radius-lg,10px);display:grid;gap:12px}
/* The row a jump landed on rings once, so the landing point is visible. */
.ts-landed{animation:ts-landed 1.8s ease-out 1}
@keyframes ts-landed{0%{box-shadow:0 0 0 2px var(--dsw-focus-ring-color,#1875e2),0 0 14px 2px rgba(24,117,226,.30)}60%{box-shadow:0 0 0 2px rgba(24,117,226,.35),0 0 6px 0 rgba(24,117,226,.12)}100%{box-shadow:0 0 0 0 rgba(24,117,226,0)}}
@media (prefers-reduced-motion:reduce){.ts-switch,.ts-switch::before{transition:none}.ts-landed{animation:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,#1875e2)}}
@media (forced-colors:active){.ts-switch{forced-color-adjust:none;background:GrayText}.ts-switch:checked{background:Highlight}.ts-switch::before{background:Canvas}.ts-switch:checked::before{background:HighlightText}}
`

    // --------------------------------------------------------------- plugin ---

    const store = createStore()

    // A refused storage write has no panel to report into when it happens on the
    // rail, so a module-level revision carries the last failure to the Session
    // header, whose status line is always mounted.
    let failureText = ''
    let failureVersion = 0
    const failureListeners = new Set()

    function reportFailure(text) {
      failureText = text
      failureVersion += 1
      for (const listener of Array.from(failureListeners)) {
        try { listener() } catch (error) { /* keep the other readers */ }
      }
    }

    function subscribeFailure(listener) {
      failureListeners.add(listener)
      return () => { failureListeners.delete(listener) }
    }

    const failureSnapshot = () => failureVersion

    /** Live stars of one Session. */
    function useMarks(sessionId) {
      const subscribe = React.useCallback((listener) => store.subscribe(sessionId, listener), [sessionId])
      const snapshot = React.useCallback(() => store.entries(sessionId), [sessionId])
      return React.useSyncExternalStore(subscribe, snapshot, snapshot)
    }

    /**
     * The star of one turn, or undefined. The snapshot returns the stored row
     * itself, whose identity is stable while other turns change, so starring one
     * reply does not re-render every other reply row.
     */
    function useTurnMark(sessionId, turn) {
      const subscribe = React.useCallback((listener) => store.subscribe(sessionId, listener), [sessionId])
      const snapshot = React.useCallback(() => {
        if (turn === null) return undefined
        return store.entries(sessionId).find((row) => row.turn === turn)
      }, [sessionId, turn])
      return React.useSyncExternalStore(subscribe, snapshot, snapshot)
    }

    return {
      name: 'dsh-important-turns',
      inject: ['slots'],
      apply(ctx) {
        // Copy: the locale service is resolved at call time, so a profile
        // without it degrades to the built-in dictionary instead of unmounting
        // the plugin. The chat dictionary is bound separately for the rail's
        // label spellings.
        let translate = (key) => DICT_EN[key] || key
        let chatTranslate = () => ''
        try {
          const locale = (() => {
            try {
              const resolved = typeof ctx.get === 'function' ? ctx.get('locale') : undefined
              return resolved || ctx.locale
            } catch (error) { return undefined }
          })()
          if (locale && typeof locale.register === 'function' && typeof locale.bind === 'function') {
            const register = () => {
              try { return locale.register(NS, { en: DICT_EN, zh: DICT_ZH }) } catch (error) { return () => {} }
            }
            if (typeof ctx.effect === 'function') ctx.effect(register, 'important-turns: dictionaries')
            else register()
            const bound = locale.bind(NS)
            translate = (key) => {
              try {
                const value = bound(key)
                if (typeof value === 'string' && value !== '' && value !== key) return value
              } catch (error) { /* fall through */ }
              return DICT_EN[key] || key
            }
            try { chatTranslate = locale.bind('chat') } catch (error) { chatTranslate = () => '' }
          }
        } catch (error) {
          console.warn('[important-turns] Locale unavailable; using built-in copy.', error instanceof Error ? error.message : 'unknown error')
        }
        const t = (key, params) => fill(translate(key), params)

        /** Reveal the review panel in the right column; @returns whether it opened. */
        const openPanel = () => {
          let right
          try { right = ctx.get('sidebarRight') } catch (error) { return false }
          if (!right || typeof right.openTab !== 'function') return false
          try { right.openTab(KIND); return true } catch (error) { return false }
        }

        // One stylesheet for the plugin's own surfaces, disposed with the plugin.
        if (typeof ctx.effect === 'function') {
          ctx.effect(() => {
            const tag = document.createElement('style')
            tag.dataset.plugin = 'dsh-important-turns'
            tag.textContent = CSS
            document.head.append(tag)
            return () => {
              tag.remove()
              // The rail sheet and a landing ring still fading go with the plugin.
              try {
                if (railStyleElement !== null) { railStyleElement.remove(); railStyleElement = null }
              } catch (error) { /* already gone */ }
              try { for (const row of document.querySelectorAll('.ts-landed')) row.classList.remove('ts-landed') } catch (error) { /* none */ }
            }
          }, 'important-turns: stylesheet')
        }

        // Right-click on a rail tick: star or unstar that turn. The gesture is
        // scoped to a conversation's own rail, so no other context menu is
        // touched, and it honours the preference that turns it off.
        if (typeof ctx.effect === 'function') {
          ctx.effect(() => {
            const onContextMenu = (event) => {
              const target = event.target
              if (!(target instanceof Element)) return
              const mark = target.closest('button[data-index][aria-label]')
              if (mark === null) return
              const scope = mark.closest('[data-conversation-session]')
              if (scope === null) return
              if (!decodePrefs(prefsRaw()).railMenu) return
              const sessionId = scope.getAttribute('data-conversation-session')
              if (!sessionId) return
              const label = mark.getAttribute('aria-label') || ''
              const runs = label.match(/\d+/g)
              if (!runs || runs.length !== 1) return
              const turn = Number(runs[0])
              if (!Number.isSafeInteger(turn) || turn < 0) return
              event.preventDefault()
              event.stopPropagation()
              const result = store.toggle(sessionId, { turn, messageId: null, title: '' })
              // The tick is the only feedback here; a refused write must not look
              // like a star that was taken.
              if (result.stored === false) reportFailure(t('note.storageFailed'))
            }
            document.addEventListener('contextmenu', onContextMenu, true)
            return () => document.removeEventListener('contextmenu', onContextMenu, true)
          }, 'important-turns: rail gesture')
        }

        // The app's other windows write the same keys; follow them.
        if (typeof ctx.effect === 'function') {
          ctx.effect(() => {
            const onStorage = (event) => {
              if (event.key === null) store.invalidateAll()
              else store.invalidate(event.key)
            }
            window.addEventListener('storage', onStorage)
            return () => window.removeEventListener('storage', onStorage)
          }, 'important-turns: cross-window stars')
        }

        // Settings → Important turns.
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'important-turns-settings',
          order: 64,
          label: () => t('rail.heading'),
          inject: () => ({ t }),
        }, RailSettings))

        // The review panel: body slot plus the tab's own chrome.
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_ID,
          inject: () => ({ t, chatT: (key, params) => chatTranslate(key, params) }),
        }, StarsPanel))

        ctx.inject(['sidebarRightTabs'], (scope) => {
          const tabs = scope.get('sidebarRightTabs')
          if (!tabs || typeof tabs.register !== 'function') return
          tabs.register({
            id: TAB_ID,
            kind: KIND,
            priority: 'extension',
            keepMounted: true,
            title: () => t('tab.title'),
            guide: [{
              id: 'important-turns',
              order: 32,
              title: () => t('tab.guide.title'),
              description: () => t('tab.guide.description'),
              icon: RailGlyph,
            }],
          })
        })

        // The star under every finalized reply.
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
          name: 'conversation.chat.assistant-actions',
          id: 'important-turns-action',
          order: 32,
          label: () => t('action.label'),
          inject: (sessionId) => ({ t, sessionId }),
        }, ActionStar))

        // The Session header entry: keeps the rail rules alive, opens the panel.
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'important-turns-header',
          order: 26,
          label: () => t('header.open'),
          inject: (sessionId) => ({
            t,
            sessionId,
            openPanel,
            chatT: (key, params) => chatTranslate(key, params),
          }),
        }, HeaderEntry))
      },
    }
  },
})
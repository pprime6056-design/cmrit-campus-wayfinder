import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'

export const ISSUE_CATEGORIES = [
  { id: 'electrical_av', label: 'Electrical / AC / AV' },
  { id: 'lab_wifi', label: 'Lab PCs / Wi-Fi' },
  { id: 'cleanliness', label: 'Cleanliness / Water' },
  { id: 'pathway_safety', label: 'Pathway / Safety' },
  { id: 'map_info', label: 'Map / Info Fix' },
  { id: 'other', label: 'Other' },
]

export const ISSUE_URGENCIES = [
  { id: 'low', label: 'Low' },
  { id: 'normal', label: 'Normal' },
  { id: 'urgent', label: 'Urgent' },
]

export const ISSUE_STATUSES = [
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'resolved', label: 'Resolved' },
]

export function issueCategoryLabel(id) {
  return ISSUE_CATEGORIES.find((c) => c.id === id)?.label ?? 'Other'
}

export function issueStatusLabel(id) {
  return ISSUE_STATUSES.find((s) => s.id === id)?.label ?? 'Open'
}

export function issueUrgencyLabel(id) {
  return ISSUE_URGENCIES.find((u) => u.id === id)?.label ?? 'Normal'
}

const PREVIEW_STORAGE_KEY = 'cmrit_issues_local_preview_v1'
const CONFIRMED_IDS_KEY = 'cmrit_issues_confirmed_v1'

function loadPreviewSeed() {
  return [
    {
      id: 'preview-1',
      location_id: 'd-block',
      location_name: 'D Block',
      floor_label: '1F',
      room_or_area: 'Seminar Hall',
      map_x: 224,
      map_y: 314,
      category: 'electrical_av',
      urgency: 'normal',
      title: 'Projector HDMI cable loose',
      description: 'Sample preview issue: HDMI cable at podium disconnects intermittently.',
      status: 'open',
      confirm_count: 3,
      admin_note: null,
      public_alert: false,
      created_at: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
      updated_at: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
      resolved_at: null,
    },
    {
      id: 'preview-2',
      location_id: 'canteen',
      location_name: 'Canteen',
      floor_label: null,
      room_or_area: 'West counter drinking water',
      map_x: 334,
      map_y: 288,
      category: 'cleanliness',
      urgency: 'normal',
      title: 'Water cooler tap dripping',
      description: 'Sample preview issue: minor leak near drinking water station.',
      status: 'in_progress',
      confirm_count: 2,
      admin_note: 'Maintenance team notified; washer replacement scheduled.',
      public_alert: false,
      created_at: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
      updated_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
      resolved_at: null,
    },
  ]
}

function readPreviewIssues() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY)
    if (!raw) {
      const seed = loadPreviewSeed()
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(seed))
      return seed
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writePreviewIssues(list) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore quota errors
  }
}

export function getConfirmedIssueIds() {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = window.localStorage.getItem(CONFIRMED_IDS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

export function markIssueConfirmedLocally(issueId) {
  if (typeof window === 'undefined' || !issueId) return
  try {
    const ids = getConfirmedIssueIds()
    ids.add(issueId)
    window.localStorage.setItem(CONFIRMED_IDS_KEY, JSON.stringify([...ids]))
  } catch {
    // Ignore storage errors
  }
}

export async function fetchIssues() {
  if (!isSupabaseConfigured || !supabase) {
    return { mode: 'preview', issues: readPreviewIssues() }
  }

  const { data, error } = await supabase
    .from('campus_issues')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) {
    throw new Error(error.message || 'Could not load campus issues from Supabase.')
  }

  return { mode: 'supabase', issues: data ?? [] }
}

export async function createIssue(payload) {
  const cleanPayload = {
    location_id: payload.locationId || null,
    location_name: String(payload.locationName || '').trim().slice(0, 80),
    floor_label: payload.floorLabel ? String(payload.floorLabel).trim().slice(0, 24) : null,
    room_or_area: payload.roomOrArea ? String(payload.roomOrArea).trim().slice(0, 80) : null,
    map_x: Number.isFinite(payload.mapX) ? Number(payload.mapX.toFixed(1)) : null,
    map_y: Number.isFinite(payload.mapY) ? Number(payload.mapY.toFixed(1)) : null,
    category: payload.category || 'other',
    urgency: payload.urgency || 'normal',
    title: String(payload.title || '').trim().slice(0, 100),
    description: String(payload.description || '').trim().slice(0, 600),
    status: 'open',
    confirm_count: 1,
    admin_note: null,
    public_alert: false,
  }

  if (!isSupabaseConfigured || !supabase) {
    const now = new Date().toISOString()
    const created = {
      ...cleanPayload,
      id: `preview-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      created_at: now,
      updated_at: now,
      resolved_at: null,
    }
    const next = [created, ...readPreviewIssues()]
    writePreviewIssues(next)
    return created
  }

  const { data, error } = await supabase
    .from('campus_issues')
    .insert(cleanPayload)
    .select()
    .single()

  if (error) {
    throw new Error(error.message || 'Could not submit issue report.')
  }

  return data
}

export async function confirmIssue(issueId) {
  if (!isSupabaseConfigured || !supabase) {
    const list = readPreviewIssues()
    let updatedItem = null
    const next = list.map((item) => {
      if (item.id === issueId && item.status !== 'resolved') {
        updatedItem = {
          ...item,
          confirm_count: (item.confirm_count || 1) + 1,
          updated_at: new Date().toISOString(),
        }
        return updatedItem
      }
      return item
    })
    writePreviewIssues(next)
    markIssueConfirmedLocally(issueId)
    return updatedItem
  }

  const { data, error } = await supabase.rpc('confirm_campus_issue', {
    issue_uuid: issueId,
  })

  if (error) {
    throw new Error(error.message || 'Could not confirm issue.')
  }

  markIssueConfirmedLocally(issueId)
  return data
}

export async function updateIssueByAdmin(issueId, updates) {
  const nextStatus = updates.status
  const cleanUpdates = {
    ...(nextStatus ? { status: nextStatus } : {}),
    ...(updates.adminNote !== undefined
      ? { admin_note: updates.adminNote?.trim() ? updates.adminNote.trim().slice(0, 400) : null }
      : {}),
    ...(typeof updates.publicAlert === 'boolean'
      ? { public_alert: nextStatus === 'resolved' ? false : updates.publicAlert }
      : {}),
  }

  if (!isSupabaseConfigured || !supabase) {
    const list = readPreviewIssues()
    const now = new Date().toISOString()
    let updatedItem = null
    const next = list.map((item) => {
      if (item.id === issueId) {
        const finalStatus = cleanUpdates.status ?? item.status
        updatedItem = {
          ...item,
          ...cleanUpdates,
          updated_at: now,
          resolved_at:
            finalStatus === 'resolved'
              ? item.resolved_at || now
              : null,
          public_alert:
            finalStatus === 'resolved'
              ? false
              : (cleanUpdates.public_alert ?? item.public_alert),
        }
        return updatedItem
      }
      return item
    })
    writePreviewIssues(next)
    return updatedItem
  }

  const { data, error } = await supabase
    .from('campus_issues')
    .update(cleanUpdates)
    .eq('id', issueId)
    .select()
    .single()

  if (error) {
    throw new Error(error.message || 'Admin update failed. Ensure you are signed in as Admin.')
  }

  return data
}

export async function deleteIssueByAdmin(issueId) {
  if (!isSupabaseConfigured || !supabase) {
    const next = readPreviewIssues().filter((item) => item.id !== issueId)
    writePreviewIssues(next)
    return
  }

  const { error } = await supabase
    .from('campus_issues')
    .delete()
    .eq('id', issueId)

  if (error) {
    throw new Error(error.message || 'Could not delete issue.')
  }
}

export function subscribeToIssues(onChange) {
  if (!isSupabaseConfigured || !supabase) return () => {}

  const channel = supabase
    .channel('campus_issues_realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'campus_issues' },
      () => {
        onChange?.()
      },
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

export async function getAdminSession() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data } = await supabase.auth.getSession()
  return data?.session ?? null
}

export function subscribeAdminAuth(callback) {
  if (!isSupabaseConfigured || !supabase) return () => {}
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback?.(session)
  })
  return () => subscription?.unsubscribe()
}

export async function signInAdmin(email, password) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.')
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) {
    throw new Error(error.message || 'Invalid admin credentials.')
  }
  return data.session
}

export async function signOutAdmin() {
  if (!isSupabaseConfigured || !supabase) return
  await supabase.auth.signOut()
}

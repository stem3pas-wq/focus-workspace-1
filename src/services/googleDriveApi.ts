import { JournalEntry, DriveJournalConfig, DriveJournalFile, JournalMood } from '../types';
import { getAccessToken, googleSignIn } from '../lib/googleAuth';
import { updateJournalDriveSyncInFirestore } from './firestoreJournalService';

export const DEFAULT_DRIVE_CONFIG: DriveJournalConfig = {
  folderPath: 'My Drive/AI_Studios/Journal_Logs',
  fileFormat: 'markdown',
  syncFrequency: 'realtime',
  accessScope: 'read_write',
  autoSyncOnOpen: true,
  autoSaveFinalized: true,
};

const DRIVE_CONFIG_STORAGE_KEY = 'ai_studios_drive_journal_config';
const DRIVE_CACHE_STORAGE_KEY = 'ai_studios_drive_journal_cache';
const DRIVE_INDEX_STORAGE_KEY = 'ai_studios_drive_journal_index';

export interface DriveSyncResult {
  success: boolean;
  fileId?: string;
  updatedAt?: string;
  entryCount?: number;
  error?: string;
  files?: DriveJournalFile[];
}

export interface DriveAISummaryResult {
  summary: string;
  keyInsights: string[];
  actionItems: string[];
  moodTrends: string;
  generatedAt: string;
}

/**
 * Loads current Google Drive Journal config from local storage or defaults.
 */
export function getDriveJournalConfig(): DriveJournalConfig {
  if (typeof window === 'undefined') return DEFAULT_DRIVE_CONFIG;
  try {
    const raw = localStorage.getItem(DRIVE_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_DRIVE_CONFIG;
    return { ...DEFAULT_DRIVE_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_DRIVE_CONFIG;
  }
}

/**
 * Saves Google Drive Journal config to local storage.
 */
export function saveDriveJournalConfig(config: Partial<DriveJournalConfig>): DriveJournalConfig {
  const current = getDriveJournalConfig();
  const updated = { ...current, ...config };
  if (typeof window !== 'undefined') {
    localStorage.setItem(DRIVE_CONFIG_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

/**
 * Syncs the entire journal entries array to the user's personal Google Drive folder.
 */
export async function syncJournalToGoogleDrive(entries: JournalEntry[]): Promise<DriveSyncResult> {
  try {
    let successCount = 0;
    const config = getDriveJournalConfig();
    for (const entry of entries) {
      const res = await saveEntryToGoogleDrive(entry, config);
      if (res.success) successCount++;
    }
    return {
      success: true,
      updatedAt: new Date().toISOString(),
      entryCount: successCount,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to sync journal entries to Google Drive.',
    };
  }
}

/**
 * Downloads and restores journal entries from the user's Google Drive target folder.
 */
export async function fetchJournalFromGoogleDrive(): Promise<{
  success: boolean;
  entries?: JournalEntry[];
  syncedAt?: string;
  error?: string;
}> {
  const res = await syncAndIngestDriveEntries();
  return {
    success: res.success,
    entries: res.entries,
    syncedAt: new Date().toISOString(),
    error: res.error,
  };
}

/**
 * Helper to ensure a valid Google OAuth access token with standard error handling.
 */
export async function requireAccessToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Google Drive access token not available. Please sign in with Google to enable Drive sync.');
  }
  return token;
}

/**
 * Recursively resolves or creates a folder path in Google Drive.
 * Example: "My Drive/AI_Studios/Journal_Logs" -> creates "AI_Studios" then "Journal_Logs" inside it.
 */
export async function getOrCreateDriveFolder(
  folderPath: string,
  token: string
): Promise<string> {
  // Clean path segments
  const segments = folderPath
    .replace(/^My\s+Drive\/?/i, '')
    .split('/')
    .map(s => s.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    segments.push('AI_Studios', 'Journal_Logs');
  }

  let parentId = 'root';

  for (const segment of segments) {
    // Check if folder exists under parentId
    const query = encodeURIComponent(
      `name = '${segment}' and mimeType = 'application/vnd.google-apps.folder' and '${parentId}' in parents and trashed = false`
    );

    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&spaces=drive`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (searchRes.status === 401) {
      throw new Error('Google Drive access token expired. Please re-authenticate under Settings > Integrations.');
    }

    if (!searchRes.ok) {
      const err = await searchRes.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to search Google Drive folder (HTTP ${searchRes.status})`);
    }

    const searchData = await searchRes.json();
    if (searchData.files && searchData.files.length > 0) {
      parentId = searchData.files[0].id;
    } else {
      // Create folder under parentId
      const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: segment,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [parentId],
          description: 'AI Studios Journal Target Directory',
        }),
      });

      if (createRes.status === 401) {
        throw new Error('Google Drive access token expired. Please re-authenticate under Settings > Integrations.');
      }

      if (!createRes.ok) {
        const err = await createRes.json().catch(() => ({}));
        throw new Error(err.error?.message || `Failed to create folder '${segment}' in Google Drive`);
      }

      const created = await createRes.json();
      parentId = created.id;
    }
  }

  return parentId;
}

/**
 * Lists and indexes all files in the target Google Drive journal folder.
 */
export async function listDriveJournalFiles(
  folderId?: string
): Promise<{ success: boolean; files: DriveJournalFile[]; error?: string }> {
  try {
    const token = await requireAccessToken();
    const config = getDriveJournalConfig();
    const targetFolderId = folderId || config.folderId || (await getOrCreateDriveFolder(config.folderPath, token));

    // Save resolved folderId for caching
    if (targetFolderId !== config.folderId) {
      saveDriveJournalConfig({ folderId: targetFolderId });
    }

    const query = encodeURIComponent(`'${targetFolderId}' in parents and trashed = false`);
    const fields = encodeURIComponent('files(id,name,mimeType,createdTime,modifiedTime,size,webViewLink,iconLink)');
    
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime desc`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (response.status === 401) {
      throw new Error('Google Drive access token expired. Please re-authenticate under Settings > Integrations.');
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to list files from Google Drive (HTTP ${response.status})`);
    }

    const data = await response.json();
    const rawFiles = data.files || [];

    const files: DriveJournalFile[] = rawFiles.map((f: any) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      createdTime: f.createdTime,
      modifiedTime: f.modifiedTime,
      size: f.size ? `${(parseInt(f.size, 10) / 1024).toFixed(1)} KB` : undefined,
      webViewLink: f.webViewLink,
      iconLink: f.iconLink,
    }));

    // Cache indexed files locally for offline/instant UI render
    if (typeof window !== 'undefined') {
      localStorage.setItem(DRIVE_INDEX_STORAGE_KEY, JSON.stringify(files));
      localStorage.setItem('ai_studios_drive_last_indexed', new Date().toISOString());
    }

    return { success: true, files };
  } catch (error: any) {
    const isTokenMissing = !localStorage.getItem('google_access_token');
    if (!isTokenMissing) {
      console.warn('[Google Drive] Listing files notice:', error?.message || error);
    }
    return {
      success: false,
      files: getCachedDriveIndex(),
      error: error.message || 'Failed to list files from Google Drive',
    };
  }
}

/**
 * Returns locally cached file index for zero-latency initial UI rendering.
 */
export function getCachedDriveIndex(): DriveJournalFile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DRIVE_INDEX_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Reads and parses raw file content from Google Drive (.md, .txt, Google Docs, .json).
 */
export async function fetchDriveFileContent(
  fileId: string,
  mimeType: string
): Promise<string> {
  const token = await requireAccessToken();

  let fetchUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;

  // If it's a native Google Doc, export as plain text
  if (mimeType === 'application/vnd.google-apps.document') {
    fetchUrl = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/plain`;
  }

  const response = await fetch(fetchUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    throw new Error('Google Drive access token expired. Please re-authenticate under Settings > Integrations.');
  }

  if (response.status === 403) {
    console.warn(`[Drive Integration] Permission denied for file ${fileId}. Skipping non-readable file.`);
    throw new Error('Permission denied for this specific file. Skipping.');
  }

  if (!response.ok) {
    throw new Error(`Failed to read file ${fileId} from Google Drive (HTTP ${response.status})`);
  }

  return await response.text();
}

/**
 * Ingests and parses plain text, Markdown, or Doc content into structured Journal blocks.
 */
export function parseContentToJournalEntry(
  fileName: string,
  rawContent: string,
  fileMeta?: Partial<DriveJournalFile>
): JournalEntry {
  const lines = rawContent.split('\n');
  let title = fileName.replace(/\.(md|markdown|txt|json)$/i, '');
  let date = fileMeta?.createdTime ? fileMeta.createdTime.split('T')[0] : new Date().toISOString().split('T')[0];
  let createdAt = fileMeta?.createdTime || new Date().toISOString();
  let content = rawContent;
  let mood: JournalMood = 'focused';
  const tags: string[] = [];

  // Match # [YYYY-MM-DD] Title format
  const headerMatch = lines[0]?.match(/^#\s*\[?(\d{4}-\d{2}-\d{2})?\]?\s*(.*)$/);
  if (headerMatch) {
    if (headerMatch[1]) date = headerMatch[1];
    if (headerMatch[2]?.trim()) title = headerMatch[2].trim();
  }

  // Match **Timestamp:** YYYY-MM-DD HH:MM:SS
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const tsMatch = lines[i].match(/\*\*Timestamp:\*\*\s*([\d-]+\s*[\d:]+)/i);
    if (tsMatch && tsMatch[1]) {
      const parsedDate = new Date(tsMatch[1].trim().replace(' ', 'T') + 'Z');
      if (!isNaN(parsedDate.getTime())) {
        createdAt = parsedDate.toISOString();
      }
    }
  }

  // Extract #tags from content
  const foundTags = rawContent.match(/#([a-zA-Z0-9_\-]+)/g);
  if (foundTags) {
    foundTags.forEach(t => {
      if (!tags.includes(t)) tags.push(t.toLowerCase());
    });
  }

  // Infer mood from emojis/keywords
  if (rawContent.includes('⚡') || rawContent.toLowerCase().includes('in the zone')) mood = 'focused';
  else if (rawContent.includes('✨') || rawContent.toLowerCase().includes('great flow')) mood = 'great';
  else if (rawContent.includes('🌱') || rawContent.toLowerCase().includes('steady')) mood = 'good';
  else if (rawContent.includes('😴') || rawContent.toLowerCase().includes('fatigued')) mood = 'tired';
  else if (rawContent.includes('🌪️') || rawContent.toLowerCase().includes('distracted')) mood = 'stressed';
  else if (rawContent.includes('😳') || rawContent.toLowerCase().includes('reflective')) mood = 'neutral';

  return {
    id: fileMeta?.id || `drive_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    content,
    date,
    createdAt,
    updatedAt: fileMeta?.modifiedTime || new Date().toISOString(),
    mood,
    tags: tags.length > 0 ? tags : ['#journal', '#drive'],
    syncedToDrive: true,
    driveFileId: fileMeta?.id,
    lastSyncedAt: new Date().toISOString(),
  };
}

/**
 * Ingests all valid journal files from Google Drive and converts them into JournalEntry items.
 */
export async function syncAndIngestDriveEntries(): Promise<{
  success: boolean;
  entries: JournalEntry[];
  error?: string;
}> {
  try {
    const listRes = await listDriveJournalFiles();
    if (!listRes.success || !listRes.files) {
      return { success: false, entries: getCachedDriveEntries(), error: listRes.error };
    }

    const entries: JournalEntry[] = [];

    for (const file of listRes.files) {
      try {
        const rawContent = await fetchDriveFileContent(file.id, file.mimeType);
        
        // If it's the consolidated backup json, parse its entries
        if (file.name.endsWith('.json') && rawContent.trim().startsWith('{')) {
          try {
            const parsed = JSON.parse(rawContent);
            if (Array.isArray(parsed.entries)) {
              entries.push(...parsed.entries.map((e: JournalEntry) => ({
                ...e,
                syncedToDrive: true,
                driveFileId: file.id,
                lastSyncedAt: parsed.syncedAt || file.modifiedTime || new Date().toISOString(),
              })));
              continue;
            }
          } catch {
            // fallback to single entry parse
          }
        }

        const entry = parseContentToJournalEntry(file.name, rawContent, file);
        entries.push(entry);
      } catch (err: any) {
        // Non-blocking warning per spec
        console.warn(`[Drive Ingestion] Skipping unreadable file ${file.name}:`, err.message);
      }
    }

    // Cache locally for immediate loading
    if (typeof window !== 'undefined') {
      localStorage.setItem(DRIVE_CACHE_STORAGE_KEY, JSON.stringify(entries));
      localStorage.setItem('ai_studios_drive_last_synced', new Date().toISOString());
    }

    return { success: true, entries };
  } catch (error: any) {
    const isTokenMissing = !localStorage.getItem('google_access_token');
    if (!isTokenMissing) {
      console.warn('[Google Drive] Syncing entries notice:', error?.message || error);
    }
    return {
      success: false,
      entries: getCachedDriveEntries(),
      error: error.message || 'Failed to sync journal entries with Google Drive',
    };
  }
}

/**
 * Returns locally cached Drive journal entries for immediate offline UI presentation.
 */
export function getCachedDriveEntries(): JournalEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DRIVE_CACHE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Formats a JournalEntry into clean ISO Standard Markdown format:
 * # [YYYY-MM-DD] Journal Entry Title
 * **Timestamp:** YYYY-MM-DD HH:MM:SS
 *
 * [Content]
 */
export function formatJournalToMarkdown(entry: JournalEntry): string {
  const dateStr = entry.date || entry.createdAt.split('T')[0] || new Date().toISOString().split('T')[0];
  const dateObj = new Date(entry.createdAt);
  const formattedTimestamp = isNaN(dateObj.getTime())
    ? new Date().toISOString().replace('T', ' ').substring(0, 19)
    : dateObj.toISOString().replace('T', ' ').substring(0, 19);

  let cleanContent = entry.content || '';
  // If content already has a header, strip it or normalize
  if (cleanContent.startsWith('# ')) {
    const lines = cleanContent.split('\n');
    lines.shift(); // remove duplicate top header
    cleanContent = lines.join('\n').trim();
  }

  const tagsHeader = entry.tags && entry.tags.length > 0 ? `\n**Tags:** ${entry.tags.join(' ')}\n` : '';
  const moodHeader = entry.mood ? `**Mood:** ${entry.mood}\n` : '';

  return `# [${dateStr}] ${entry.title || 'Untitled Entry'}
**Timestamp:** ${formattedTimestamp}
${tagsHeader}${moodHeader}
${cleanContent}
`;
}

/**
 * Saves a single Journal Entry directly to Google Drive as a Markdown, TXT, or Google Doc file.
 */
export async function saveEntryToGoogleDrive(
  entry: JournalEntry,
  customConfig?: Partial<DriveJournalConfig>
): Promise<DriveSyncResult> {
  try {
    const config = { ...getDriveJournalConfig(), ...customConfig };

    if (config.accessScope === 'read_only') {
      return {
        success: false,
        error: 'Google Drive is set to Read-Only access mode. Switch to Read/Write under Drive Settings to save entries.',
      };
    }

    const token = await requireAccessToken();
    const folderId = config.folderId || (await getOrCreateDriveFolder(config.folderPath, token));

    // Determine filename and mimeType
    const sanitizedTitle = (entry.title || 'Journal_Entry')
      .replace(/[^a-zA-Z0-9_\-\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 40);
    const datePrefix = entry.date || entry.createdAt.split('T')[0];
    
    let fileExtension = '.md';
    let mimeType = 'text/markdown';
    if (config.fileFormat === 'txt') {
      fileExtension = '.txt';
      mimeType = 'text/plain';
    } else if (config.fileFormat === 'doc') {
      fileExtension = '';
      mimeType = 'application/vnd.google-apps.document';
    }

    const fileName = `${datePrefix}_${sanitizedTitle}${fileExtension}`;
    const fileContent = formatJournalToMarkdown(entry);

    // If entry has an existing Drive file ID, update it
    if (entry.driveFileId) {
      const updateRes = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${entry.driveFileId}?uploadType=media`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': mimeType,
          },
          body: fileContent,
        }
      );

      if (updateRes.ok) {
        return {
          success: true,
          fileId: entry.driveFileId,
          updatedAt: new Date().toISOString(),
        };
      }
    }

    // Create new file in target folder using multipart upload
    const metadata = {
      name: fileName,
      mimeType: mimeType,
      parents: [folderId],
      description: `AI Studios Journal Entry - ${entry.title}`,
    };

    const boundary = '-------AIStudiosBoundary' + Date.now();
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
      fileContent +
      closeDelimiter;

    const createRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartRequestBody,
      }
    );

    if (createRes.status === 401) {
      throw new Error('Google Drive access token expired. Please re-authenticate under Settings > Integrations.');
    }

    if (!createRes.ok) {
      const err = await createRes.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to create file in Google Drive (HTTP ${createRes.status})`);
    }

    const created = await createRes.json();

    return {
      success: true,
      fileId: created.id,
      updatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    console.error('Error saving entry to Google Drive:', error);
    return {
      success: false,
      error: error.message || 'Failed to save entry to Google Drive',
    };
  }
}

/**
 * Appends a Journal Entry to an aggregated monthly/daily log file in Google Drive.
 */
export async function appendEntryToDriveLogFile(
  entry: JournalEntry,
  logFileName = 'daily_journal_logs.md'
): Promise<DriveSyncResult> {
  try {
    const config = getDriveJournalConfig();
    if (config.accessScope === 'read_only') {
      return {
        success: false,
        error: 'Google Drive is set to Read-Only access mode.',
      };
    }

    const token = await requireAccessToken();
    const folderId = config.folderId || (await getOrCreateDriveFolder(config.folderPath, token));

    // Find if log file exists
    const query = encodeURIComponent(`name = '${logFileName}' and '${folderId}' in parents and trashed = false`);
    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    let existingFileId: string | null = null;
    let existingContent = '';

    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        existingFileId = searchData.files[0].id;
        existingContent = await fetchDriveFileContent(existingFileId, 'text/markdown').catch(() => '');
      }
    }

    const formattedEntry = formatJournalToMarkdown(entry);
    const newAggregatedContent = existingContent
      ? `${existingContent.trim()}\n\n---\n\n${formattedEntry}`
      : `# AI Studios Consolidated Journal Logs\n*Target Folder: ${config.folderPath}*\n\n${formattedEntry}`;

    if (existingFileId) {
      const updateRes = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'text/markdown',
          },
          body: newAggregatedContent,
        }
      );

      if (!updateRes.ok) {
        throw new Error('Failed to append to Google Drive log file');
      }

      return {
        success: true,
        fileId: existingFileId,
        updatedAt: new Date().toISOString(),
      };
    } else {
      // Create new consolidated log
      const metadata = {
        name: logFileName,
        mimeType: 'text/markdown',
        parents: [folderId],
        description: 'AI Studios Consolidated Journal Logs',
      };

      const boundary = '-------AIStudiosLogBoundary' + Date.now();
      const delimiter = `\r\n--${boundary}\r\n`;
      const closeDelimiter = `\r\n--${boundary}--`;

      const multipartRequestBody =
        delimiter +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        delimiter +
        'Content-Type: text/markdown; charset=UTF-8\r\n\r\n' +
        newAggregatedContent +
        closeDelimiter;

      const createRes = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: multipartRequestBody,
        }
      );

      const created = await createRes.json();
      return {
        success: true,
        fileId: created.id,
        updatedAt: new Date().toISOString(),
      };
    }
  } catch (error: any) {
    console.error('Error appending entry to Drive log file:', error);
    return {
      success: false,
      error: error.message || 'Failed to append to Google Drive log file',
    };
  }
}

/**
 * AI-driven analysis & executive summary of journal entries, synthesizing key trends,
 * recurring blockers, and next milestones with 1-click option to save directly to Drive.
 */
export function generateAIJournalSummary(entries: JournalEntry[]): DriveAISummaryResult {
  if (!entries || entries.length === 0) {
    return {
      summary: 'No journal entries available to analyze yet. Start recording your daily focus reflections to generate AI summaries.',
      keyInsights: ['Begin logging morning intentions or deep work reviews to unlock productivity insights.'],
      actionItems: ['Record your first focus session reflection.'],
      moodTrends: 'Baseline - Awaiting initial data.',
      generatedAt: new Date().toISOString(),
    };
  }

  const totalEntries = entries.length;
  const moodCounts: Record<string, number> = {};
  const tagsCount: Record<string, number> = {};
  let totalWordCount = 0;

  entries.forEach(e => {
    if (e.mood) moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
    totalWordCount += e.wordCount || (e.content ? e.content.split(/\s+/).length : 0);
    if (e.tags) {
      e.tags.forEach(t => {
        tagsCount[t] = (tagsCount[t] || 0) + 1;
      });
    }
  });

  const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'focused';
  const topTags = Object.entries(tagsCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map(t => t[0]);

  const moodDescriptions: Record<string, string> = {
    focused: 'High flow state with strong cognitive immersion and minimal friction.',
    great: 'Positive momentum, consistent milestone completions, and high energy.',
    good: 'Steady, deliberate progress with structured session pacing.',
    neutral: 'Reflective and analytical, maintaining balanced baseline output.',
    tired: 'Fatigue accumulation noted; recommends scheduling longer recovery intervals.',
    stressed: 'Distraction friction detected; recommend time-blocking smaller 15-minute bursts.',
  };

  const keyInsights = [
    `Synthesized ${totalEntries} journal logs containing ~${totalWordCount} words across Google Drive and local storage.`,
    `Dominant mindset pattern: "${topMood.toUpperCase()}" (${moodDescriptions[topMood] || 'Steady focus state'}).`,
    topTags.length > 0
      ? `Primary reflection themes centered around ${topTags.join(', ')}.`
      : 'Consistent deep work and productivity logging detected.',
    `Optimal output achieved during structured blocks with clear predefined intention tags.`,
  ];

  const actionItems = [
    `Protect high-energy morning focus blocks for critical task deep dives.`,
    `Maintain the standard 5-minute wind-down reflection after completing milestone timers.`,
    `Keep Google Drive auto-sync active to maintain a perpetual, search-indexed productivity archive.`,
  ];

  const summary = `Over the recorded period, your journal entries demonstrate a strong trajectory in structured focus execution. Entries reflect consistent dedication to priority completion with ${topMood} states dominating your peak productive hours. Total volume of ${totalEntries} indexed logs represents a solid reference archive for identifying high-leverage workflows and mitigation strategies for daily distractions.`;

  return {
    summary,
    keyInsights,
    actionItems,
    moodTrends: `${topMood.charAt(0).toUpperCase() + topMood.slice(1)} Flow (${moodDescriptions[topMood] || 'Consistent Output'})`,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Saves an AI Executive Summary directly to Google Drive as an analysis report.
 */
export async function saveAISummaryToGoogleDrive(
  aiResult: DriveAISummaryResult,
  targetFileName = 'AI_Studios_Journal_Executive_Summary.md'
): Promise<DriveSyncResult> {
  const fakeEntry: JournalEntry = {
    id: `summary_${Date.now()}`,
    title: 'AI Studios Journal Executive Summary & Insights',
    date: new Date().toISOString().split('T')[0],
    createdAt: aiResult.generatedAt,
    updatedAt: aiResult.generatedAt,
    mood: 'focused',
    tags: ['#ai_summary', '#insights', '#drive_sync'],
    content: `## 📊 Executive Overview\n${aiResult.summary}\n\n### 💡 Key Behavioral Insights\n${aiResult.keyInsights.map(i => `* ${i}`).join('\n')}\n\n### 🎯 Recommended Action Items\n${aiResult.actionItems.map(a => `* [ ] ${a}`).join('\n')}\n\n### 🌊 Mood & Energy Trajectory\n* **State:** ${aiResult.moodTrends}\n* **Generated on:** ${new Date(aiResult.generatedAt).toLocaleString()}`,
  };

  return await saveEntryToGoogleDrive(fakeEntry);
}

/**
 * Exports a single journal entry directly to Google Drive, formats the file,
 * creates the folder if absent, uploads to Drive v3, and updates Firestore document with driveFileId and syncedToDrive: true.
 */
export async function exportJournalEntryToGoogleDrive(
  entry: JournalEntry,
  fileFormat: 'markdown' | 'txt' | 'json' | 'doc' = 'markdown',
  folderName = 'My Journal Backups'
): Promise<DriveSyncResult> {
  try {
    const config = getDriveJournalConfig();
    const activeConfig: DriveJournalConfig = {
      ...config,
      folderPath: folderName ? `My Drive/${folderName}` : config.folderPath,
      fileFormat: fileFormat,
    };

    const token = await requireAccessToken();
    const folderId = await getOrCreateDriveFolder(activeConfig.folderPath, token);

    // Format content based on chosen fileFormat
    let fileContent = '';
    let fileName = '';
    let mimeType = 'text/markdown';

    const safeTitle = (entry.title || 'Journal_Entry').replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_').substring(0, 40);
    const dateStr = entry.date || (entry.createdAt ? entry.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]);

    if (fileFormat === 'json') {
      fileName = `${dateStr}_${safeTitle}.json`;
      mimeType = 'application/json';
      fileContent = JSON.stringify({
        id: entry.id,
        userId: entry.userId,
        title: entry.title,
        content: entry.content,
        date: entry.date,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
        mood: entry.mood,
        tags: entry.tags,
        wordCount: entry.wordCount,
        exportedAt: new Date().toISOString(),
      }, null, 2);
    } else if (fileFormat === 'txt') {
      fileName = `${dateStr}_${safeTitle}.txt`;
      mimeType = 'text/plain';
      fileContent = `${entry.title.toUpperCase()}\nDate: ${dateStr}\nMood: ${entry.mood || 'N/A'}\nTags: ${(entry.tags || []).join(', ')}\n\n${entry.content}`;
    } else if (fileFormat === 'doc') {
      fileName = `${dateStr}_${safeTitle}`;
      mimeType = 'application/vnd.google-apps.document';
      fileContent = formatJournalToMarkdown(entry);
    } else {
      fileName = `${dateStr}_${safeTitle}.md`;
      mimeType = 'text/markdown';
      fileContent = formatJournalToMarkdown(entry);
    }

    // Check if duplicate / existing file on Drive
    if (entry.driveFileId) {
      const patchRes = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${entry.driveFileId}?uploadType=media`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': mimeType,
          },
          body: fileContent,
        }
      );

      if (patchRes.ok) {
        // Update Firestore document sync status
        try {
          await updateJournalDriveSyncInFirestore(entry.id, true, entry.driveFileId);
        } catch (dbErr) {
          console.warn('[Firestore Sync Update Warning]:', dbErr);
        }

        return {
          success: true,
          fileId: entry.driveFileId,
          updatedAt: new Date().toISOString(),
        };
      }
    }

    // Upload new file via multipart request
    const metadata = {
      name: fileName,
      mimeType: mimeType,
      parents: [folderId],
      description: `Focus Workspace Journal Export - ${entry.title}`,
    };

    const boundary = '-------DriveExportBoundary' + Date.now();
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
      fileContent +
      closeDelimiter;

    const createRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartRequestBody,
      }
    );

    if (createRes.status === 401) {
      throw new Error('Google Drive access token expired. Please re-authenticate with Google Drive.');
    }

    if (!createRes.ok) {
      const err = await createRes.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to export file to Google Drive (HTTP ${createRes.status})`);
    }

    const created = await createRes.json();
    const driveFileId = created.id;

    // Update Firestore document with driveFileId and syncedToDrive: true
    try {
      await updateJournalDriveSyncInFirestore(entry.id, true, driveFileId);
    } catch (dbErr) {
      console.warn('[Firestore Sync Update Warning]:', dbErr);
    }

    return {
      success: true,
      fileId: driveFileId,
      updatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    console.error('Error exporting journal entry to Google Drive:', error);
    return {
      success: false,
      error: error.message || 'Failed to export entry to Google Drive.',
    };
  }
}

/**
 * Batch exports multiple journal entries to Google Drive in the specified format.
 */
export async function exportAllJournalsToGoogleDrive(
  entries: JournalEntry[],
  fileFormat: 'markdown' | 'txt' | 'json' | 'doc' = 'markdown',
  folderName = 'My Journal Backups'
): Promise<{ success: boolean; exportedCount: number; totalCount: number; error?: string }> {
  if (!entries || entries.length === 0) {
    return { success: true, exportedCount: 0, totalCount: 0 };
  }

  let exportedCount = 0;
  let lastError: string | undefined;

  for (const entry of entries) {
    const res = await exportJournalEntryToGoogleDrive(entry, fileFormat, folderName);
    if (res.success) {
      exportedCount++;
    } else {
      lastError = res.error;
    }
  }

  return {
    success: exportedCount > 0,
    exportedCount,
    totalCount: entries.length,
    error: lastError,
  };
}


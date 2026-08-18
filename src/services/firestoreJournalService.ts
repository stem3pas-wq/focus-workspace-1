import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp, 
  Timestamp,
  Unsubscribe 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { JournalEntry, FirestoreJournalDoc } from '../types';

export const JOURNALS_COLLECTION = 'journals';

/**
 * Converts a Firestore document snapshot data to standard application JournalEntry.
 */
export function mapDocToJournalEntry(id: string, data: any): JournalEntry {
  let createdAtIso = new Date().toISOString();
  if (data.createdAt) {
    if (data.createdAt instanceof Timestamp) {
      createdAtIso = data.createdAt.toDate().toISOString();
    } else if (data.createdAt.seconds) {
      createdAtIso = new Date(data.createdAt.seconds * 1000).toISOString();
    } else if (typeof data.createdAt === 'string') {
      createdAtIso = data.createdAt;
    }
  }

  let updatedAtIso = createdAtIso;
  if (data.updatedAt) {
    if (data.updatedAt instanceof Timestamp) {
      updatedAtIso = data.updatedAt.toDate().toISOString();
    } else if (data.updatedAt.seconds) {
      updatedAtIso = new Date(data.updatedAt.seconds * 1000).toISOString();
    } else if (typeof data.updatedAt === 'string') {
      updatedAtIso = data.updatedAt;
    }
  }

  return {
    id,
    userId: data.userId || '',
    title: data.title || 'Untitled Reflection',
    content: data.content || '',
    date: data.date || (createdAtIso.split('T')[0]),
    createdAt: createdAtIso,
    updatedAt: updatedAtIso,
    mood: data.mood,
    tags: Array.isArray(data.tags) ? data.tags : [],
    wordCount: data.wordCount || 0,
    syncedToDrive: Boolean(data.syncedToDrive),
    driveFileId: data.driveFileId || undefined,
    lastSyncedAt: data.lastSyncedAt || undefined,
  };
}

/**
 * Creates a new journal entry in Firebase Firestore.
 */
export async function createJournalInFirestore(
  entryData: {
    title: string;
    content: string;
    date?: string;
    mood?: any;
    tags?: string[];
    wordCount?: number;
    syncedToDrive?: boolean;
    driveFileId?: string;
  },
  userId: string
): Promise<JournalEntry> {
  if (!userId) {
    throw new Error('User ID is required to save journal entry to Firestore.');
  }

  const journalsRef = collection(db, JOURNALS_COLLECTION);
  const newDocRef = doc(journalsRef);

  const docPayload: Record<string, any> = {
    userId,
    title: entryData.title || 'Untitled Reflection',
    content: entryData.content || '',
    date: entryData.date || new Date().toISOString().split('T')[0],
    mood: entryData.mood || 'neutral',
    tags: entryData.tags || [],
    wordCount: entryData.wordCount || 0,
    syncedToDrive: Boolean(entryData.syncedToDrive),
    driveFileId: entryData.driveFileId || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(newDocRef, docPayload);

  return {
    id: newDocRef.id,
    userId,
    title: docPayload.title,
    content: docPayload.content,
    date: docPayload.date,
    mood: docPayload.mood,
    tags: docPayload.tags,
    wordCount: docPayload.wordCount,
    syncedToDrive: docPayload.syncedToDrive,
    driveFileId: docPayload.driveFileId || undefined,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Updates an existing journal entry in Firestore.
 */
export async function updateJournalInFirestore(
  entry: JournalEntry,
  userId: string
): Promise<void> {
  if (!userId) {
    throw new Error('User ID is required to update journal entry.');
  }
  if (!entry.id) {
    throw new Error('Journal entry ID is missing.');
  }

  const docRef = doc(db, JOURNALS_COLLECTION, entry.id);
  
  const updatePayload: Record<string, any> = {
    userId,
    title: entry.title || 'Untitled Reflection',
    content: entry.content || '',
    date: entry.date || new Date().toISOString().split('T')[0],
    mood: entry.mood || 'neutral',
    tags: entry.tags || [],
    wordCount: entry.wordCount || 0,
    syncedToDrive: Boolean(entry.syncedToDrive),
    driveFileId: entry.driveFileId || null,
    updatedAt: serverTimestamp(),
  };

  if (entry.lastSyncedAt) {
    updatePayload.lastSyncedAt = entry.lastSyncedAt;
  }

  await setDoc(docRef, updatePayload, { merge: true });
}

/**
 * Deletes a journal entry from Firestore.
 */
export async function deleteJournalFromFirestore(
  entryId: string,
  userId: string
): Promise<void> {
  if (!userId) {
    throw new Error('User ID is required to delete journal entry.');
  }
  const docRef = doc(db, JOURNALS_COLLECTION, entryId);
  await deleteDoc(docRef);
}

/**
 * Updates only the Google Drive sync status for a journal document in Firestore.
 */
export async function updateJournalDriveSyncInFirestore(
  entryId: string,
  syncedToDrive: boolean,
  driveFileId?: string | null
): Promise<void> {
  const docRef = doc(db, JOURNALS_COLLECTION, entryId);
  await updateDoc(docRef, {
    syncedToDrive: Boolean(syncedToDrive),
    driveFileId: driveFileId || null,
    lastSyncedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Fetches all journal entries for a specific user from Firestore.
 */
export async function fetchUserJournalsFromFirestore(userId: string): Promise<JournalEntry[]> {
  if (!userId) return [];

  const journalsRef = collection(db, JOURNALS_COLLECTION);
  const q = query(
    journalsRef,
    where('userId', '==', userId)
  );

  const snapshot = await getDocs(q);
  const entries: JournalEntry[] = [];
  snapshot.forEach((d) => {
    entries.push(mapDocToJournalEntry(d.id, d.data()));
  });

  // Sort in descending order of createdAt/date in memory
  return entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Subscribes in real-time to changes in the user's journals collection.
 */
export function subscribeToUserJournals(
  userId: string,
  onUpdate: (entries: JournalEntry[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!userId) {
    onUpdate([]);
    return () => {};
  }

  const journalsRef = collection(db, JOURNALS_COLLECTION);
  const q = query(
    journalsRef,
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: JournalEntry[] = [];
      snapshot.forEach((d) => {
        entries.push(mapDocToJournalEntry(d.id, d.data()));
      });
      entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(entries);
    },
    (error) => {
      console.error('[Firestore Journals Subscription Error]:', error);
      if (onError) onError(error);
    }
  );
}

import { editorDb } from "../models/editorDb";
import type { Document } from "../models/Document";
import type { Change } from "../models/Change";

// Auto-sync when online
let syncInterval: ReturnType<typeof setTimeout> | null = null;

export const startAutoSync = (docId: number, intervalMs: number = 30000) => {
	if (syncInterval) clearInterval(syncInterval);

	syncInterval = setInterval(async () => {
		if (navigator.onLine) {
			const result = await documentService.syncWithBackend(docId);
			if (result.success && result.syncedCount > 0) {
				console.log(`Auto-synced ${result.syncedCount} changes`);
			}
		}
	}, intervalMs);
};

export const stopAutoSync = () => {
	if (syncInterval) {
		clearInterval(syncInterval);
		syncInterval = null;
	}
};

export const documentService = {
	async createDocument(title: string, content: string): Promise<number> {
		return await editorDb.documents.add({
			title,
			content,
			created_at: new Date(),
			last_synced_change_id: 0,
		} as Document);
	},

	async getDocument(id: number): Promise<Document | undefined> {
		return await editorDb.documents.get(id);
	},

	async updateDocumentSnapshot(
		id: number,
		content: string,
		lastSyncedChangeId: number
	): Promise<void> {
		await editorDb.documents.update(id, {
			content,
			last_synced_change_id: lastSyncedChangeId,
		});
	},

	async getUnsyncedChanges(docId: number): Promise<Change[]> {
		return await editorDb.changes
			.where({ doc_id: docId, synced: false })
			.sortBy("id");
	},

	async markChangesAsSynced(changeIds: number[]): Promise<void> {
		await editorDb.changes
			.where("id")
			.anyOf(changeIds)
			.modify({ synced: true });
	},

	async syncWithBackend(
		docId: number
	): Promise<{ success: boolean; syncedCount: number }> {
		try {
			const unsyncedChanges = await this.getUnsyncedChanges(docId);
			if (unsyncedChanges.length === 0) {
				return { success: true, syncedCount: 0 };
			}

			// TODO: Replace with actual backend API call
			// const response = await fetch('/api/sync-changes', {
			//   method: 'POST',
			//   body: JSON.stringify({ docId, changes: unsyncedChanges })
			// });

			// Simulate network failure for now
			const isOnline = navigator.onLine;
			if (!isOnline) {
				console.log(
					"Offline - changes saved locally, will sync when online"
				);
				return { success: false, syncedCount: 0 };
			}

			// Simulate successful sync for demo
			const changeIds = unsyncedChanges.map((change) => change.id!);
			await this.markChangesAsSynced(changeIds);

			// Update document snapshot
			const latestContent = await this.reconstructDocument(docId);
			const lastChangeId = Math.max(...changeIds, 0);
			await this.updateDocumentSnapshot(
				docId,
				latestContent,
				lastChangeId
			);

			return { success: true, syncedCount: changeIds.length };
		} catch (error) {
			console.error("Sync failed:", error);
			return { success: false, syncedCount: 0 };
		}
	},

	async cleanupSyncedChanges(
		docId: number,
		keepCount: number = 100
	): Promise<void> {
		const syncedChanges = await editorDb.changes
			.where({ doc_id: docId, synced: true })
			.reverse()
			.sortBy("id");

		if (syncedChanges.length > keepCount) {
			const toDelete = syncedChanges.slice(keepCount);
			const idsToDelete = toDelete.map((change) => change.id!);
			await editorDb.changes.bulkDelete(idsToDelete);
		}
	},

	async reconstructDocument(docId: number): Promise<string> {
		const doc = await this.getDocument(docId);
		if (!doc) {
			// If no document exists, reconstruct from all changes
			const changes = await editorDb.changes
				.where('doc_id')
				.equals(docId)
				.sortBy('id');
			
			if (changes.length === 0) return '';
			
			let content = '';
			for (const change of changes) {
				if (change.insertedText === '') {
					// Deletion
					content = content.slice(0, change.from) + content.slice(change.to);
				} else {
					// Insertion
					content = content.slice(0, change.from) + change.insertedText + content.slice(change.to);
				}
			}
			return content;
		}

		// Reconstruct from document snapshot + unsaved changes
		const changes = await editorDb.changes
			.where("doc_id")
			.equals(docId)
			.and((change) => change.id! > doc.last_synced_change_id)
			.sortBy("id");

		let content = doc.content;
		for (const change of changes) {
			if (change.insertedText === "") {
				// Deletion
				content =
					content.slice(0, change.from) + content.slice(change.to);
			} else {
				// Insertion
				content =
					content.slice(0, change.from) +
					change.insertedText +
					content.slice(change.to);
			}
		}

		return content;
	},

	async getPendingChangesCount(docId: number): Promise<number> {
		return await editorDb.changes
			.where({ doc_id: docId, synced: false })
			.count();
	},
};

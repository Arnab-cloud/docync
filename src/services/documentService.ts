import { editorDb } from "../models/editorDb";
import type { Document } from "../models/Document";
import type { Change } from "../models/Change";

// Auto-sync when online
let syncInterval: ReturnType<typeof setTimeout> | null = null;
const AUTO_SYNC_INERVAL = 5000;

export const startAutoSync = (
	docId: number,
	intervalMs: number = AUTO_SYNC_INERVAL
) => {
	if (syncInterval) clearInterval(syncInterval);
	console.log(`🔄 Starting auto-sync for document ${docId} (interval: ${intervalMs}ms)`);

	syncInterval = setInterval(async () => {
		if (navigator.onLine) {
			console.log(`⏰ Auto-sync triggered for document ${docId}`);
			const result = await documentService.syncWithBackendV2(docId);
			if (result.success && result.syncedCount > 0) {
				console.log(`✅ Auto-synced ${result.syncedCount} changes`);
			}
		} else {
			console.log(`📴 Offline - skipping auto-sync`);
		}
	}, intervalMs);
};

export const stopAutoSync = () => {
	if (syncInterval) {
		console.log(`⏹️ Stopping auto-sync`);
		clearInterval(syncInterval);
		syncInterval = null;
	}
};

export const documentService = {
	generateUniqueDocId(): number {
		return Date.now() + Math.floor(Math.random() * 1000);
	},

	async createLocalDocument(docId?: number): Promise<number> {
		const id = docId || this.generateUniqueDocId();
		return await editorDb.documents.add({
			id,
			title: "Untitled Document",
			content: "",
			created_at: new Date(),
			last_synced_change_id: 0,
		} as Document);
	},

	async saveDocumentToBackend(
		docId: number,
		title: string
	): Promise<boolean> {
		try {
			const response = await fetch(
				`${import.meta.env.VITE_BASE_URL}/api/documents`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ id: docId, title }),
				}
			);

			if (response.ok) {
				await editorDb.documents.update(docId, { title });
				return true;
			}
			return false;
		} catch (error) {
			console.error("Failed to save document:", error);
			return false;
		}
	},

	async renameDocument(docId: number, title: string): Promise<boolean> {
		try {
			const response = await fetch(
				`${import.meta.env.VITE_BASE_URL}/api/documents/${docId}/title`,
				{
					method: "PUT",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ title }),
				}
			);

			if (response.ok) {
				await editorDb.documents.update(docId, { title });
				return true;
			}
			return false;
		} catch (error) {
			console.error("Failed to rename document:", error);
			return false;
		}
	},
	async createDocument(title: string, content: string): Promise<number> {
		const id = this.generateUniqueDocId();
		return await editorDb.documents.add({
			id,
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

	async syncWithBackendV2(
		docId: number
	): Promise<{ success: boolean; syncedCount: number }> {
		console.log(`🔄 Starting sync for document ${docId}`);
		try {
			if (!navigator.onLine) {
				console.log("❌ Offline - skipping sync");
				return { success: false, syncedCount: 0 };
			}

			const doc = await this.getDocument(docId);
			if (!doc) {
				console.error(`❌ Document ${docId} not found`);
				throw new Error("Document not found");
			}

			const unsyncedChanges = await this.getUnsyncedChanges(docId);
			console.log(`📝 Found ${unsyncedChanges.length} unsynced changes`);
			
			if (unsyncedChanges.length === 0) {
				console.log("✅ No changes to sync");
				return { success: true, syncedCount: 0 };
			}

			// 🔹 SEND TO BACKEND
			console.log(`📤 Sending ${unsyncedChanges.length} changes to backend`);
			const response = await fetch(
				`${import.meta.env.VITE_BASE_URL}/api/sync`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						docId,
						baseVersion: doc.last_synced_change_id,
						changes: unsyncedChanges.map((c) => ({
							from: c.from,
							to: c.to,
							insertedText: c.insertedText,
						})),
					}),
				}
			);

			if (!response.ok) {
				console.error(`❌ Sync request failed: ${response.status}`);
				throw new Error("Sync failed");
			}

			const result = await response.json();
			console.log(`📥 Received sync response:`, result);

			// 🔹 APPLY SNAPSHOT FROM BACKEND
			console.log(`💾 Updating local document with new content`);
			await editorDb.transaction(
				"rw",
				editorDb.documents,
				editorDb.changes,
				async () => {
					await editorDb.documents.update(docId, {
						content: result.content,
						last_synced_change_id: result.newVersion,
					});

					const changeIds = unsyncedChanges.map((c) => c.id!);
					await editorDb.changes.bulkDelete(changeIds);
					console.log(`🗑️ Deleted ${changeIds.length} synced changes`);
				}
			);

			console.log(`✅ Sync completed successfully - ${unsyncedChanges.length} changes`);
			return {
				success: true,
				syncedCount: unsyncedChanges.length,
			};
		} catch (error) {
			console.error("❌ Sync failed:", error);
			return { success: false, syncedCount: 0 };
		}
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
				.where("doc_id")
				.equals(docId)
				.sortBy("id");

			if (changes.length === 0) return "";

			let content = "";
			for (const change of changes) {
				if (change.insertedText === "") {
					// Deletion
					content =
						content.slice(0, change.from) +
						content.slice(change.to);
				} else {
					// Insertion
					content =
						content.slice(0, change.from) +
						change.insertedText +
						content.slice(change.to);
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

	async getLastUpdatedDocument(): Promise<Document | undefined> {
		return await editorDb.documents.toCollection().last();
	},

	async findOrCreateUntitledDocument(): Promise<{
		id: number;
		content: string;
	}> {
		// Look for existing untitled document
		const docs = await editorDb.documents.toArray();
		const untitled = docs.find((doc) => doc.title === "Untitled Document");

		if (untitled) {
			const content = await this.reconstructDocument(untitled.id);
			return { id: untitled.id, content };
		}

		// Create new untitled document if none exists
		const id = await this.createLocalDocument();
		return { id, content: "" };
	},
};

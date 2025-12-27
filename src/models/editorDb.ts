import Dexie, { type Table } from "dexie";
import type { Document } from "./Document";
import type { Change } from "./Change";

const DB_NAME = "EditorDB";

class EditorDB extends Dexie {
	documents!: Table<Document, number>;
	changes!: Table<Change, number>;

	constructor() {
		super(DB_NAME);

		this.version(2).stores({
			documents: "++id, u_doc_id, created_at, title",
			changes: "++id, doc_id, synced, [doc_id+synced]",
		});
	}
}

export const editorDb = new EditorDB();

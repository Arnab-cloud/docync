export interface Document {
	id: number;
	u_doc_id: number;
	title: string;
	content: string;
	created_at: Date;
	last_synced_change_id: number;
}

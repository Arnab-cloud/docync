export interface Change {
	id: number;
	doc_id: number;
	from: number;
	to: number;
	insertedText: string;
	timestamp: Date;
	synced: boolean;
}
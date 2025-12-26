import Dexie, { type Table } from "dexie";
import type { TodoList } from "./TotoList";
import type { TodoItem } from "./TodoItem";

const DB_NAME = "TodoDB";

class TodoDB extends Dexie {
	todoLists!: Table<TodoList, number>;
	todoItems!: Table<TodoItem, number>;

	constructor() {
		super(DB_NAME);

		this.version(1).stores({
			todoLists: "++id",
			todoItems: "++id, list_id",
		});
	}
}

export const db = new TodoDB();

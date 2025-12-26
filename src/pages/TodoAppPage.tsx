import { useState, useEffect } from "react";
import { db } from "../models/db";
import type { TodoList } from "../models/TotoList";
import type { TodoItem } from "../models/TodoItem";
import TodoListItem from "../components/TodoListItem";
import TodoItemComponent from "../components/TodoItemComponent";
import AddForm from "../components/AddForm";

export default function TodoAppPage() {
	const [lists, setLists] = useState<TodoList[]>([]);
	const [items, setItems] = useState<TodoItem[]>([]);
	const [selectedList, setSelectedList] = useState<number | null>(null);
	const [newListTitle, setNewListTitle] = useState("");
	const [newItemTitle, setNewItemTitle] = useState("");

	useEffect(() => {
		loadLists();
	}, []);

	useEffect(() => {
		if (selectedList) {
			loadItems(selectedList);
		}
	}, [selectedList]);

	const loadLists = async () => {
		const allLists = await db.todoLists.toArray();
		setLists(allLists);
	};

	const loadItems = async (listId: number) => {
		const listItems = await db.todoItems
			.where("list_id")
			.equals(listId)
			.toArray();
		setItems(listItems);
	};

	const addList = async () => {
		if (newListTitle.trim()) {
			await db.todoLists.add({ title: newListTitle } as TodoList);
			setNewListTitle("");
			loadLists();
		}
	};

	const addItem = async () => {
		if (newItemTitle.trim() && selectedList) {
			await db.todoItems.add({
				title: newItemTitle,
				list_id: selectedList,
				done: false,
			} as TodoItem);
			setNewItemTitle("");
			loadItems(selectedList);
		}
	};

	const toggleItem = async (item: TodoItem) => {
		await db.todoItems.update(item.id, { done: !item.done });
		if (selectedList) loadItems(selectedList);
	};

	return (
		<div className="p-5 max-w-4xl mx-auto">
			<h1 className="text-3xl font-bold mb-6">Todo App</h1>

			<AddForm
				value={newListTitle}
				onChange={setNewListTitle}
				onSubmit={addList}
				placeholder="New list title"
				buttonText="Add List"
			/>

			<div className="flex gap-5">
				<div className="flex-1">
					<h3 className="text-xl font-semibold mb-3">Lists</h3>
					{lists.map((list) => (
						<TodoListItem
							key={list.id}
							list={list}
							isSelected={selectedList === list.id}
							onSelect={setSelectedList}
						/>
					))}
				</div>

				<div className="flex-2">
					{selectedList && (
						<>
							<h3 className="text-xl font-semibold mb-3">Items</h3>
							<AddForm
								value={newItemTitle}
								onChange={setNewItemTitle}
								onSubmit={addItem}
								placeholder="New item"
								buttonText="Add Item"
							/>
							{items.map((item) => (
								<TodoItemComponent
									key={item.id}
									item={item}
									onToggle={toggleItem}
								/>
							))}
						</>
					)}
				</div>
			</div>
		</div>
	);
}
import type { TodoItem } from '../models/TodoItem'

interface Props {
  item: TodoItem
  onToggle: (item: TodoItem) => void
}

export default function TodoItemComponent({ item, onToggle }: Props) {
  return (
    <div
      onClick={() => onToggle(item)}
      className={`p-2 cursor-pointer bg-gray-50 hover:bg-gray-100 rounded mb-2 ${
        item.done ? 'line-through text-gray-500' : ''
      }`}
    >
      {item.title}
    </div>
  )
}
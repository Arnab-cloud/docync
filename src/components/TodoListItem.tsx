import type { TodoList } from '../models/TotoList'

interface Props {
  list: TodoList
  isSelected: boolean
  onSelect: (id: number) => void
}

export default function TodoListItem({ list, isSelected, onSelect }: Props) {
  return (
    <div
      onClick={() => onSelect(list.id)}
      className={`p-3 cursor-pointer rounded mb-2 ${
        isSelected ? 'bg-blue-200' : 'bg-gray-100 hover:bg-gray-200'
      }`}
    >
      {list.title}
    </div>
  )
}
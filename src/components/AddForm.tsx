interface Props {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder: string
  buttonText: string
}

export default function AddForm({ value, onChange, onSubmit, placeholder, buttonText }: Props) {
  return (
    <div className="flex gap-2 mb-4">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        onKeyPress={(e) => e.key === 'Enter' && onSubmit()}
        className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <button
        onClick={onSubmit}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {buttonText}
      </button>
    </div>
  )
}
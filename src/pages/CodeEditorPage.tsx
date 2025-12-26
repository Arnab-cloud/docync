import CodeEditor from "../components/Editor";

export default function CodeEditorPage() {
	return (
		<div className="p-5">
			<h1 className="text-3xl font-bold mb-6">Code Editor</h1>
			<div className="border border-gray-300 rounded">
				<CodeEditor initialValue={""} docId={100} />
			</div>
		</div>
	);
}

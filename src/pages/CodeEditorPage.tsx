import { useState, useEffect } from "react";
import CodeEditor from "../components/Editor";
import { documentService } from "../services/documentService";

export default function CodeEditorPage() {
	const docId = 100;
	const [initialValue, setInitialValue] = useState("");
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		const loadContent = async () => {
			try {
				setIsLoading(true);
				const reconstructedContent =
					await documentService.reconstructDocument(docId);
				setInitialValue(reconstructedContent);
			} catch (error) {
				console.error("Failed to load content:", error);
				setInitialValue(""); // Fallback to empty
			} finally {
				setIsLoading(false);
			}
		};

		loadContent();
	}, [docId]);

	if (isLoading) {
		return (
			<div className="p-5">
				<h1 className="text-3xl font-bold mb-6">Code Editor</h1>
				<div className="border border-gray-300 rounded p-4">
					Loading...
				</div>
			</div>
		);
	}

	return (
		<div className="p-5">
			<h1 className="text-3xl font-bold mb-6">Code Editor</h1>
			<div className="border border-gray-300 rounded">
				<CodeEditor initialValue={initialValue} docId={docId} />
			</div>
		</div>
	);
}

import { useState, useEffect, useRef } from "react";
import CodeEditor from "../components/Editor";
import {
	documentService,
	startAutoSync,
	stopAutoSync,
} from "../services/documentService";

export default function CodeEditorPage() {
	const [docId, setDocId] = useState<number | null>(null);
	const [initialValue, setInitialValue] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [documentTitle, setDocumentTitle] = useState("Untitled Document");
	const [isSaved, setIsSaved] = useState(false);
	const hasInitialized = useRef(false);

	useEffect(() => {
		if (hasInitialized.current) return;
		hasInitialized.current = true;

		const initDocument = async () => {
			try {
				setIsLoading(true);
				// Get last updated document or create single untitled
				const lastDoc = await documentService.getLastUpdatedDocument();

				if (lastDoc) {
					// Use existing document
					setDocId(lastDoc.id);
					setDocumentTitle(lastDoc.title);
					setIsSaved(lastDoc.title !== "Untitled Document");

					const content = await documentService.reconstructDocument(
						lastDoc.id
					);
					setInitialValue(content);
					if (lastDoc.title !== "Untitled Document")
						startAutoSync(lastDoc.id);
				} else {
					const id = await documentService.createLocalDocument();
					setDocId(id);
					setInitialValue("");

					// Do not start autosyncing yet
					// startAutoSync(id);
				}
			} catch (error) {
				console.error("Failed to initialize document:", error);
				setInitialValue("");
			} finally {
				setIsLoading(false);
			}
		};

		initDocument();

		return () => {
			stopAutoSync();
		};
	}, []);

	const handleSaveDocument = async () => {
		if (!docId) return;

		const title = prompt("Enter document title:", documentTitle);
		if (!title) return;

		const success = await documentService.saveDocumentToBackend(
			docId,
			title
		);
		if (success) {
			setDocumentTitle(title);
			setIsSaved(true);
			alert("Document saved successfully!");
		} else {
			alert("Failed to save document");
		}
	};

	const handleRenameDocument = async () => {
		if (!docId || !isSaved) return;

		const title = prompt("Enter new title:", documentTitle);
		if (!title) return;

		const success = await documentService.renameDocument(docId, title);
		if (success) {
			setDocumentTitle(title);
			alert("Document renamed successfully!");
		} else {
			alert("Failed to rename document");
		}
	};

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
			<div className="flex justify-between items-center mb-6">
				<h1 className="text-3xl font-bold">{documentTitle}</h1>
				<div className="flex gap-2">
					{!isSaved ? (
						<button
							onClick={handleSaveDocument}
							className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
						>
							Save Document
						</button>
					) : (
						<button
							onClick={handleRenameDocument}
							className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
						>
							Rename
						</button>
					)}
				</div>
			</div>
			{docId ? (
				<div className="border border-gray-300 rounded">
					<CodeEditor initialValue={initialValue} docId={docId} />
				</div>
			) : (
				<div> DocId not found</div>
			)}
		</div>
	);
}

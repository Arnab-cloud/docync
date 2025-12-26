import { EditorState } from "@codemirror/state";
import { basicSetup } from "codemirror";
import { EditorView } from "codemirror";
import { useEffect, useRef, useState, useCallback } from "react";
import { editorDb } from "../models/editorDb";
import type { Change } from "../models/Change";

type Props = {
	initialValue?: string;
	docId: number;
};

type DiffType = {
	from: number;
	to: number;
	insertedText: string;
};

export default function CodeEditor({ initialValue = "", docId }: Props) {
	const containerRef = useRef<HTMLDivElement | null>(null);
	const viewRef = useRef<EditorView | null>(null);
	const [diffs, setDiffs] = useState<DiffType[]>([]);
	const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const saveChangesToDB = useCallback(async () => {
		if (diffs.length === 0) return;

		// Capture current diffs to save
		const changesToSave = diffs.map(
			(diff) =>
				({
					doc_id: docId,
					from: diff.from,
					to: diff.to,
					insertedText: diff.insertedText,
					timestamp: new Date(),
					synced: false,
				} as Change)
		);

		try {
			console.log("Saving changes");
			await editorDb.changes.bulkAdd(changesToSave);
			// Only remove the changes that were actually saved
			setDiffs((prevDiffs) => prevDiffs.slice(changesToSave.length));
			console.log("Changes saved");
		} catch (error) {
			console.error("Failed to save changes:", error);
		}
	}, [diffs, docId]);

	const debouncedSave = useCallback(() => {
		if (saveTimeoutRef.current) {
			clearTimeout(saveTimeoutRef.current);
		}
		saveTimeoutRef.current = setTimeout(saveChangesToDB, 1000);
	}, [saveChangesToDB]);

	useEffect(() => {
		if (!containerRef.current) return;

		const state = EditorState.create({
			doc: initialValue,
			extensions: [
				basicSetup,

				EditorView.updateListener.of((update) => {
					if (update.docChanged) {
						update.changes.iterChanges(
							(from, to, _fromB, _toB, inserted) => {
								// DELETE
								if (from < to) {
									setDiffs((old_val) => [
										...old_val,
										{ from, to, insertedText: "" },
									]);
								}

								const insertedText = inserted.toString();
								if (insertedText.length) {
									setDiffs((old_val) => [
										...old_val,
										{ from, to, insertedText },
									]);
								}
								debouncedSave();
							}
						);
					}
				}),
			],
		});

		const view = new EditorView({
			state: state,
			parent: containerRef.current,
		});

		viewRef.current = view;

		return () => {
			if (saveTimeoutRef.current) {
				clearTimeout(saveTimeoutRef.current);
			}
			view.destroy();
		};
	}, [debouncedSave]);

	return (
		<div>
			<div ref={containerRef} />
			<button
				onClick={() => {
					console.log("Current diffs:", diffs);
				}}
			>
				Show Diffs
			</button>
			{/* <button onClick={saveChangesToDB}>Save Now</button> */}
		</div>
	);
}

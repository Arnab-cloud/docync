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
	const diffsRef = useRef<DiffType[]>([]);
	const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const saveChangesToDB = useCallback(async () => {
		console.log("call is here");
		if (diffsRef.current.length === 0) return;

		console.log("call does not reach here");
		// Capture current diffs to save
		const changesToSave = diffsRef.current.map(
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
			const remainingDiffs = diffsRef.current.slice(changesToSave.length);
			diffsRef.current = remainingDiffs;
			setDiffs(remainingDiffs);
			console.log("Changes saved");
		} catch (error) {
			console.error("Failed to save changes:", error);
		}
	}, [docId]);

	useEffect(() => {
		if (!containerRef.current || viewRef.current) return;

		const state = EditorState.create({
			doc: initialValue,
			extensions: [
				basicSetup,

				EditorView.updateListener.of((update) => {
					if (update.docChanged) {
						update.changes.iterChanges(
							(from, to, _fromB, _toB, inserted) => {
								const newDiffs = [];

								// DELETE
								if (from < to) {
									newDiffs.push({
										from,
										to,
										insertedText: "",
									});
								}

								const insertedText = inserted.toString();
								if (insertedText.length) {
									newDiffs.push({ from, to, insertedText });
								}

								if (newDiffs.length > 0) {
									diffsRef.current = [
										...diffsRef.current,
										...newDiffs,
									];
									setDiffs([...diffsRef.current]);

									// Handle debouncing directly
									if (saveTimeoutRef.current) {
										clearTimeout(saveTimeoutRef.current);
									}
									console.log("Setting time out");
									saveTimeoutRef.current = setTimeout(() => {
										saveChangesToDB();
									}, 1000);
								}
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
			viewRef.current = null;
		};
	}, [initialValue]);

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

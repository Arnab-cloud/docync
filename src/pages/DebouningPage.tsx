import { useMemo, useState } from "react";

export default function DebouncingPage() {
	const [value, setValue] = useState<string>("");

	const updateDataBase = () => {
		console.log("Database updated");
	};
	const debouncedSetRun = useMemo(() => {
		let intervalId: ReturnType<typeof setTimeout>;

		return () => {
			clearTimeout(intervalId);
			intervalId = setTimeout(() => {
				updateDataBase();
			}, 1000);
		};
	}, []);

	return (
		<div className="w-full h-100 flex justify-center items-center flex-col gap-2">
			<div className="border-2">
				<input
					type="text"
					value={value}
					onChange={(e) => {
						setValue(e.target.value);
						debouncedSetRun();
					}}
				/>
			</div>
		</div>
	);
}

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { db } from "./models/db.ts";

// TODO: DANGER CODE::: remove
if (import.meta.env.DEV) {
	(window as any).resetDB = async () => {
		await db.delete();
		location.reload();
	};
}

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<App />
	</StrictMode>
);

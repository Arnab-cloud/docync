import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import CodeEditorPage from "./pages/CodeEditorPage";
import TodoAppPage from "./pages/TodoAppPage";
import DebouncingPage from "./pages/DebouningPage";

function App() {
	return (
		<Router>
			<div className="min-h-screen bg-gray-50">
				<Navbar />
				<Routes>
					<Route path="/" element={<DebouncingPage />} />
					<Route path="/editor" element={<CodeEditorPage />} />
					<Route path="/todo" element={<TodoAppPage />} />
				</Routes>
			</div>
		</Router>
	);
}

export default App;

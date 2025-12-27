import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import CodeEditorPage from "./pages/CodeEditorPage";

function App() {
	return (
		<Router>
			<div className="min-h-screen bg-gray-50">
				<Navbar />
				<Routes>
					<Route path="/" element={<CodeEditorPage />} />
				</Routes>
			</div>
		</Router>
	);
}

export default App;

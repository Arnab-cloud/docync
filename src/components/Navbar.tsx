import { Link, useLocation } from "react-router-dom";

export default function Navbar() {
	const location = useLocation();

	return (
		<nav className="bg-blue-600 text-white p-4">
			<div className="max-w-6xl mx-auto flex gap-6">
				<Link
					to="/"
					className={`px-4 py-2 rounded ${
						location.pathname === "/"
							? "bg-blue-800"
							: "hover:bg-blue-700"
					}`}
				>
					Debouncing Page
				</Link>
				<Link
					to="/editor"
					className={`px-4 py-2 rounded ${
						location.pathname === "/editor"
							? "bg-blue-800"
							: "hover:bg-blue-700"
					}`}
				>
					Code Editor
				</Link>
				<Link
					to="/todo"
					className={`px-4 py-2 rounded ${
						location.pathname === "/todo"
							? "bg-blue-800"
							: "hover:bg-blue-700"
					}`}
				>
					Todo App
				</Link>
			</div>
		</nav>
	);
}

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
					Editor
				</Link>
			</div>
		</nav>
	);
}




function HomePage({ user, setUser }) {

    const handleLogout = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include",
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Logout failed");
            }
            setUser(null);
        } catch (error) {
            console.log("Logout error:", error.message);
            alert(error.message || "Logout failed");
        }

    }
  return (
    <div>
      <h1>Welcome, {user.firstName}!</h1>
      <p>Your role is: {user.role}</p>
      <button onClick={handleLogout} className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition">Logout</button>
    </div>
  );
}
export default HomePage;

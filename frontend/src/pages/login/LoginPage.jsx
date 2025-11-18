import { useState } from "react";

const LoginPage = ({setUser}) => {
    const [formData, setFormData] = useState({
        username: "",
        password: ""
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData),
                credentials: "include",
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Login failed");
            }
            setUser(data);
            return data;
        } catch (error) {
            console.log("Login error:", error.message);
            alert(error.message || "Login failed");

        }
    }

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    }
    return (
        <>
            <form onSubmit={handleSubmit} className="flex flex-col justify-center items-center h-screen space-y-4">
                <div className="flex flex-col items-start">
                    <label className="text-black mb-1">Username</label>
                    <input
                     name="username"
                     onChange={handleInputChange} 
                     value={formData.username}
                     type="text"
                     className="bg-gray-500 text-white px-3 py-3 rounded" />
                </div>
                
                <div className="flex flex-col items-start">
                    <label className="text-black mb-1">Password</label>
                    <input 
                     name="password"
                     onChange={handleInputChange}
                     value={formData.password}
                     type="password" 
                     className="bg-gray-500 text-white px-3 py-2 rounded" />
                </div>
                <button type="submit" className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition">Login</button>
            </form>

        </>
    )

}
export default LoginPage;

import { useState } from "react";

const LoginPage = ({ setUser }) => {
    const [step, setStep] = useState("email"); // "email", "firstLogin", "login"
    const [email, setEmail] = useState("");
    const [formData, setFormData] = useState({
        password: "",
        confirmPassword: ""
    });
    const [error, setError] = useState("");

    // Check email
    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        setError("");
        
        try {
            const res = await fetch("/api/auth/check-email", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email }),
                credentials: "include",
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to check email");
            }

            if (data.firstLogin) {
                setStep("firstLogin");
            } else {
                setStep("login");
            }
        } catch (error) {
            setError(error.message || "Failed to check email");
        }
    };

    // Set password for first login
    const handleSetPassword = async (e) => {
        e.preventDefault();
        setError("");

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        try {
            const res = await fetch("/api/auth/set-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password: formData.password,
                    confirmPassword: formData.confirmPassword
                }),
                credentials: "include",
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to set password");
            }

            setUser(data.user);
        } catch (error) {
            setError(error.message || "Failed to set password");
        }
    };

    // Regular login
    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password: formData.password
                }),
                credentials: "include",
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Login failed");
            }

            setUser(data);
        } catch (error) {
            setError(error.message || "Login failed");
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleBack = () => {
        setStep("email");
        setFormData({ password: "", confirmPassword: "" });
        setError("");
    };

    return (
        <div className="flex flex-col justify-center items-center h-screen">
            {/* Email Input */}
            {step === "email" && (
                <form onSubmit={handleEmailSubmit} className="flex flex-col space-y-4 w-64">
                    <h2 className="text-2xl font-bold text-black mb-4">Login</h2>
                    
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                            {error}
                        </div>
                    )}

                    <div className="flex flex-col items-start">
                        <label className="text-black mb-1">Email</label>
                        <input
                            name="email"
                            onChange={(e) => setEmail(e.target.value)}
                            value={email}
                            type="email"
                            required
                            className="bg-gray-500 text-white px-3 py-3 rounded w-full"
                        />
                    </div>
                    <button
                        type="submit"
                        className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition"
                    >
                        Continue
                    </button>
                </form>
            )}

            {/* First Login - Set Password */}
            {step === "firstLogin" && (
                <form onSubmit={handleSetPassword} className="flex flex-col space-y-4 w-80">
                    <h2 className="text-2xl font-bold text-black mb-2">Set Your Password</h2>
                    <p className="text-gray-600 mb-2">Welcome! Please create a password for your account.</p>
                    
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                            {error}
                        </div>
                    )}

                    <div className="flex flex-col items-start">
                        <label className="text-black mb-1">Email</label>
                        <input
                            type="email"
                            value={email}
                            disabled
                            className="bg-gray-300 text-gray-600 px-3 py-3 rounded w-full"
                        />
                    </div>

                    <div className="flex flex-col items-start">
                        <label className="text-black mb-1">Password</label>
                        <input
                            name="password"
                            onChange={handleInputChange}
                            value={formData.password}
                            type="password"
                            required
                            minLength={6}
                            className="bg-gray-500 text-white px-3 py-3 rounded w-full"
                        />
                    </div>

                    <div className="flex flex-col items-start">
                        <label className="text-black mb-1">Confirm Password</label>
                        <input
                            name="confirmPassword"
                            onChange={handleInputChange}
                            value={formData.confirmPassword}
                            type="password"
                            required
                            minLength={6}
                            className="bg-gray-500 text-white px-3 py-3 rounded w-full"
                        />
                    </div>

                    <div className="flex space-x-2">
                        <button
                            type="button"
                            onClick={handleBack}
                            className="bg-gray-400 hover:bg-gray-500 text-white font-semibold px-6 py-2 rounded-full transition"
                        >
                            Back
                        </button>
                        <button
                            type="submit"
                            className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition"
                        >
                            Set Password
                        </button>
                    </div>
                </form>
            )}

            {/* Regular Login */}
            {step === "login" && (
                <form onSubmit={handleLogin} className="flex flex-col space-y-4 w-64">
                    <h2 className="text-2xl font-bold text-black mb-4">Login</h2>
                    
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                            {error}
                        </div>
                    )}

                    <div className="flex flex-col items-start">
                        <label className="text-black mb-1">Email</label>
                        <input
                            type="email"
                            value={email}
                            disabled
                            className="bg-gray-300 text-gray-600 px-3 py-3 rounded w-full"
                        />
                    </div>

                    <div className="flex flex-col items-start">
                        <label className="text-black mb-1">Password</label>
                        <input
                            name="password"
                            onChange={handleInputChange}
                            value={formData.password}
                            type="password"
                            required
                            className="bg-gray-500 text-white px-3 py-3 rounded w-full"
                        />
                    </div>

                    <div className="flex space-x-2">
                        <button
                            type="button"
                            onClick={handleBack}
                            className="bg-gray-400 hover:bg-gray-500 text-white font-semibold px-6 py-2 rounded-full transition"
                        >
                            Back
                        </button>
                        <button
                            type="submit"
                            className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition"
                        >
                            Login
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default LoginPage;
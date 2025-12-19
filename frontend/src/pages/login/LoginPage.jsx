import { useState } from "react";

const LoginPage = ({ setUser }) => {
    const [step, setStep] = useState("email");
    const [email, setEmail] = useState("");
    const [formData, setFormData] = useState({
        password: "",
        confirmPassword: ""
    });
    const [error, setError] = useState("");

    const handleEmailSubmit = async () => {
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

    const handleSetPassword = async () => {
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

    const handleLogin = async () => {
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

    const handleKeyPress = (e, submitFunc) => {
        if (e.key === 'Enter') {
            submitFunc();
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900">
            <div className="w-full max-w-md">
                <div className="bg-white/5 backdrop-blur-md border border-white/10 shadow-xl rounded-2xl pt-8 pb-10 px-10 transition-all duration-300">
                    {/* Logo/Brand */}
                    <div className="text-center mb-8">
                        <h1 className="text-4xl font-bold text-white tracking-tight">ADEPI</h1>
                    </div>

                    {/* Email Input */}
                    {step === "email" && (
                        <div className="space-y-6">
                            <div className="text-center">
                                <h2 className="text-2xl font-semibold text-white">Welcome Back</h2>
                                <p className="text-sm text-gray-300 mt-1">Enter your email to continue</p>
                            </div>
                            
                            {error && (
                                <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg text-sm">
                                    {error}
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-300">Email Address</label>
                                <input
                                    name="email"
                                    onChange={(e) => setEmail(e.target.value)}
                                    onKeyPress={(e) => handleKeyPress(e, handleEmailSubmit)}
                                    value={email}
                                    type="email"
                                    placeholder="you@example.com"
                                    className="w-full px-4 py-3 bg-gray-900/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_rgb(17,24,39)_inset] [&:-webkit-autofill]:bg-transparent"
                                />
                            </div>

                            <button
                                onClick={handleEmailSubmit}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-all"
                            >
                                Continue
                            </button>
                        </div>
                    )}

                    {/* First Login - Set Password */}
                    {step === "firstLogin" && (
                        <div className="space-y-6">
                            <div className="text-center">
                                <h2 className="text-2xl font-semibold text-white">Create Password</h2>
                                <p className="text-sm text-gray-300 mt-1">Welcome! Set up your account password</p>
                            </div>
                            
                            {error && (
                                <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg text-sm">
                                    {error}
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-300">Email Address</label>
                                <input
                                    type="email"
                                    value={email}
                                    disabled
                                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-gray-400"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-300">Password</label>
                                <input
                                    name="password"
                                    onChange={handleInputChange}
                                    value={formData.password}
                                    type="password"
                                    minLength={6}
                                    placeholder="Enter your password"
                                    className="w-full px-4 py-3 bg-gray-900/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_rgb(17,24,39)_inset]"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-300">Confirm Password</label>
                                <input
                                    name="confirmPassword"
                                    onChange={handleInputChange}
                                    onKeyPress={(e) => handleKeyPress(e, handleSetPassword)}
                                    value={formData.confirmPassword}
                                    type="password"
                                    minLength={6}
                                    placeholder="Confirm your password"
                                    className="w-full px-4 py-3 bg-gray-900/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_rgb(17,24,39)_inset]"
                                />
                            </div>

                            <div className="space-y-2">
                                <button
                                    onClick={handleSetPassword}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-all"
                                >
                                    Create Account
                                </button>
                                <button
                                    onClick={handleBack}
                                    className="w-full bg-gray-700 hover:bg-gray-600 text-white font-medium py-3 rounded-xl transition-all"
                                >
                                    Back
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Regular Login */}
                    {step === "login" && (
                        <div className="space-y-6">
                            <div className="text-center">
                                <h2 className="text-2xl font-semibold text-white">Welcome Back</h2>
                                <p className="text-sm text-gray-300 mt-1">Enter your password to continue</p>
                            </div>
                            
                            {error && (
                                <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg text-sm">
                                    {error}
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-300">Email Address</label>
                                <input
                                    type="email"
                                    value={email}
                                    disabled
                                    className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl text-gray-400"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-300">Password</label>
                                <input
                                    name="password"
                                    onChange={handleInputChange}
                                    onKeyPress={(e) => handleKeyPress(e, handleLogin)}
                                    value={formData.password}
                                    type="password"
                                    placeholder="Enter your password"
                                    className="w-full px-4 py-3 bg-gray-900/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_rgb(17,24,39)_inset]"
                                />
                            </div>

                            <div className="space-y-2">
                                <button
                                    onClick={handleLogin}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-all"
                                >
                                    Sign In
                                </button>
                                <button
                                    onClick={handleBack}
                                    className="w-full bg-gray-700 hover:bg-gray-600 text-white font-medium py-3 rounded-xl transition-all"
                                >
                                    Back
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Footer */}
                    <p className="text-gray-400 text-center text-sm mt-10">ADEPI • Business Management</p>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;

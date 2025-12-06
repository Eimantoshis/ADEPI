import { MainMenuButton } from '../../components/MainMenuButton'
import profileImage from '../../images/user_profile.png';
import staffImage from '../../images/staff.png';
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

function SuperAdminHomePage({ user, setUser }) {
    const navigate = useNavigate();
    const [showLogout, setShowLogout] = useState(false);
    const logoutDropdownRef = useRef(null);
    const userProfileButtonRef = useRef(null);

    const handleUsernameClick = () => {
        setShowLogout(!showLogout);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                logoutDropdownRef.current && !logoutDropdownRef.current.contains(event.target) &&
                userProfileButtonRef.current && !userProfileButtonRef.current.contains(event.target)
            ) {
                setShowLogout(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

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
            setShowLogout(false);
        } catch (error) {
            console.log("Logout error:", error.message);
            alert(error.message || "Logout failed");
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center p-4">
                <div className="text-lg font-bold">
                    Home
                </div>

                <div ref={userProfileButtonRef} onClick={handleUsernameClick} className="cursor-pointer flex items-center space-x-3 text-sm text-gray-700">
                    <div>{user.name} {user.surname}</div>
                    <img
                        className="h-8 w-8 rounded-full object-cover"
                        src={profileImage}
                        alt="User Profile"
                    />
                </div>
            </div>
            
            {showLogout && (
                <div ref={logoutDropdownRef} className="absolute right-10 -mt-5 w-30 bg-white shadow-lg rounded-lg p-2 border border-gray-200">
                    <button onClick={handleLogout} className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition">
                        Logout
                    </button>
                </div>
            )}

            <div className="my-10 w-9/10 mt-10 mx-auto border-t-5 border-gray-300"></div>

            <div className="mt-15 flex justify-center">
                <MainMenuButton 
                    text="Staff" 
                    iconImage={staffImage} 
                    onClick={() => navigate('/staff')}
                />
            </div>
        </div>
    );
}

export default SuperAdminHomePage;
import { MainMenuButton } from '../../components/MainMenuButton'

import profileImage from '../../images/user_profile.png';
import ordersImage from '../../images/shopping_cart.png';
import reservationsImage from '../../images/calendar.png';

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from "react-router-dom";

import {fetchMyMonthlyTips} from "../../api/ordersApi.js";

function StaffHomePage({ user, setUser }) {
    const navigate = useNavigate(); 
    const [showLogout, setShowLogout] = useState(false);
    const logoutDropdownRef = useRef(null);
    const userProfileButtonRef = useRef(null);

    const [monthlyTips, setMonthlyTips] = useState(null);
    const [tipsError, setTipsError] = useState(null);

    // Open logout dropdown when clicked on user name and surname
    const handleUsernameClick = () => {
        setShowLogout(!showLogout);
    };

    // Close logout dropdown if clicked outside
    useEffect(() => {
        // Function to handle clicks outside of dropdown
        const handleClickOutside = (event) => {
            if (
                logoutDropdownRef.current && !logoutDropdownRef.current.contains(event.target) &&
                userProfileButtonRef.current && !userProfileButtonRef.current.contains(event.target)
            ) {
                setShowLogout(false);
            }
        };

        // Add event listener for clicks outside
        document.addEventListener("mousedown", handleClickOutside);

        // Cleanup the event listener
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    useEffect(() => {
        fetchMyMonthlyTips()
            .then((data) => {
                setMonthlyTips(data);
            })
            .catch((err) => {
                console.error("Failed to fetch monthly tips:", err);
                setTipsError("Failed to load tips");
            });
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
      {/* <p>Your role is: {user.role}</p> */}
      <div className="flex justify-between items-center p-4">
          {/* Monthly tips card */}
          <div className="flex justify-center mt-6">
              <div className="bg-white shadow-md rounded-xl px-8 py-5 text-center min-w-[220px]">
                  <div className="text-gray-500 text-sm">
                      This month's tips
                  </div>

                  <div className="text-2xl font-bold text-gray-800 mt-2">
                      €{monthlyTips ? monthlyTips.totalTips.toFixed(2) : "0.00"}
                  </div>

                  {tipsError && (
                      <div className="text-red-500 text-xs mt-2">
                          {tipsError}
                      </div>
                  )}
              </div>
          </div>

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
            <button onClick={handleLogout} className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition">Logout</button>
        </div>
        )}

      <div className="mt-55 flex flex-wrap justify-center space-y-12">
          <div className="flex space-x-4 justify-center w-full">
              <MainMenuButton text="Orders" iconImage={ordersImage} onClick={() => navigate("/orders")}/>
              <MainMenuButton text="Reservations" iconImage={reservationsImage}/>
          </div>
      </div>



    </div>
  );
}
export default StaffHomePage;

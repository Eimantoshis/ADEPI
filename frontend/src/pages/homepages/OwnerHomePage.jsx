import { TodaysOrders } from '../../components/TodaysOrders'
import { UpcomingReservations } from '../../components/UpcomingReservations'
import { TodaysSales } from '../../components/TodaysSales'
import { MainMenuButton } from '../../components/MainMenuButton'

import profileImage from '../../images/user_profile.png';
import ordersImage from '../../images/shopping_cart.png';
import reservationsImage from '../../images/calendar.png';
import taxImage from '../../images/tax.png';
import staffImage from '../../images/staff.png';
import discountsImage from '../../images/discounts.png';

import { Building2 } from 'lucide-react';


import { useState, useEffect, useRef } from 'react';
import { useNavigate } from "react-router-dom";

function OwnerHomePage({ user, setUser }) {
    const navigate = useNavigate(); 
    const [showLogout, setShowLogout] = useState(false);
    const logoutDropdownRef = useRef(null);
    const userProfileButtonRef = useRef(null);

    const [todaysOrdersStats, setTodaysOrdersStats] = useState(null);
    const [upcomingReservationsCount, setUpcomingReservationsCount] = useState(null);
    const [todaysSales, setTodaysSales] = useState(null);

    const fetchTodaysOrdersStats = async () => {
        try {
            const res = await fetch("/api/orders/todaysOrdersStats", {
                credentials: "include"
            });

            const data = await res.json();

            if(!res.ok) {
                throw new Error(data.error || "Today's orders statistics fetch failed");
            }

            setTodaysOrdersStats(data.stats);
        } catch (error) {
            console.log("Today's orders statistics fetch error:", error.message);
        }
    }

    const fetchUpcomingReservationsCount = async () => {
        try {
            const res = await fetch("/api/reservations/upcoming", {
                credentials: "include"
            });

            const data = await res.json();

            if(!res.ok) {
                throw new Error(data.error || "Upcoming reservations count fetch failed");
            }

            setUpcomingReservationsCount(data.count);
        } catch (error) {
            console.log("Upcoming reservations count fetch error:", error.message);
        }
    }

    const fetchTodaysSales = async () => {
        try {
            const res = await fetch("/api/orders/todaysSales", {
                credentials: "include"
            });

            const data = await res.json();

            if(!res.ok) {
                throw new Error(data.error || "Today's sales fetch failed");
            }

            setTodaysSales(data.sales);
        } catch (error) {
            console.log("Today's sales fetch error:", error.message);
        }
    }

    useEffect(() => {
        fetchTodaysOrdersStats();
        fetchUpcomingReservationsCount();
        fetchTodaysSales();
    }, []);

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

            <div className="flex space-x-15 mx-4">
                <div className="w-1/3">
                    <TodaysOrders activeCount={todaysOrdersStats?.activeCount} finishedCount={todaysOrdersStats?.finishedCount} />
                </div>
                <div className="w-1/3">
                    <UpcomingReservations reservationCount={upcomingReservationsCount ?? 0}/>
                </div>
                <div className="w-1/3">
                    <TodaysSales salesAmount={todaysSales ?? 0} />
                </div>
            </div>

            <div className="my-10 w-9/10 mt-10 mx-auto border-t-5 border-gray-300"></div>

                  <div className="mt-15 flex flex-wrap justify-center space-y-12">
                      <div className="flex space-x-4 justify-center w-full">
                          <MainMenuButton text="Orders" iconImage={ordersImage} onClick={() => navigate("/orders")}/>
                          <MainMenuButton text="Reservations" iconImage={reservationsImage}/>
                          <MainMenuButton text="Taxes" iconImage={taxImage} onClick={() => navigate('/taxes')}/>
                      </div>
                

                <div className="flex space-x-4 justify-center w-full">
                    <MainMenuButton 
                        text="Business" 
                        icon={Building2}
                        onClick={() => navigate('/business')}
                    />
                    <MainMenuButton 
                        text="Discounts" 
                        iconImage={discountsImage}
                        onClick={() => navigate('/discounts')}/>
                </div>
            </div>
        </div>
    );
}

export default OwnerHomePage;
import { TodaysOrders } from '../../components/TodaysOrders'
import { UpcomingReservations } from '../../components/UpcomingReservations'
import { TodaysSales } from '../../components/TodaysSales'

import profileImage from '../../images/user_profile.png'
import ordersImage from '../../images/shopping_cart.png'
import reservationsImage from '../../images/calendar.png'
import taxImage from '../../images/tax.png'
import staffImage from '../../images/staff.png'
import discountsImage from '../../images/discounts.png'

import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

function OwnerHomePage({ user, setUser }) {
  const navigate = useNavigate()
  const [showLogout, setShowLogout] = useState(false)
  const logoutDropdownRef = useRef(null)
  const userProfileButtonRef = useRef(null)

  const [todaysOrdersStats, setTodaysOrdersStats] = useState(null)
  const [upcomingReservationsCount, setUpcomingReservationsCount] = useState(null)
  const [todaysSales, setTodaysSales] = useState(null)

  const fetchTodaysOrdersStats = async () => {
    try {
      const res = await fetch('/api/orders/todaysOrdersStats', {
        credentials: 'include',
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Today's orders statistics fetch failed")
      }

      setTodaysOrdersStats(data.stats)
    } catch (error) {
      console.log("Today's orders statistics fetch error:", error.message)
    }
  }

  const fetchUpcomingReservationsCount = async () => {
    try {
      const res = await fetch('/api/reservations/upcoming-count', {
        credentials: 'include',
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Upcoming reservations count fetch failed')
      }

      setUpcomingReservationsCount(data.count)
    } catch (error) {
      console.log('Upcoming reservations count fetch error:', error.message)
    }
  }

  const fetchTodaysSales = async () => {
    try {
      const res = await fetch('/api/orders/todaysSales', {
        credentials: 'include',
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Today's sales fetch failed")
      }

      setTodaysSales(data.sales)
    } catch (error) {
      console.log("Today's sales fetch error:", error.message)
    }
  }

  useEffect(() => {
    fetchTodaysOrdersStats()
    fetchUpcomingReservationsCount()
    fetchTodaysSales()
  }, [])

  const handleUsernameClick = () => {
    setShowLogout(!showLogout)
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        logoutDropdownRef.current &&
        !logoutDropdownRef.current.contains(event.target) &&
        userProfileButtonRef.current &&
        !userProfileButtonRef.current.contains(event.target)
      ) {
        setShowLogout(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleLogout = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Logout failed')
      }
      setUser(null)
      setShowLogout(false)
    } catch (error) {
      console.log('Logout error:', error.message)
      alert(error.message || 'Logout failed')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
        <div className="flex items-center justify-between px-8 py-2">
            <div className="text-2xl font-bold text-white tracking-tight">
                ADEPI
            </div>

            <div className="text-center">
                <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                Owner Dashboard
                </h1>
                <p className="text-xs text-slate-300">
                Overview of your business performance
                </p>
            </div>

            <div
                ref={userProfileButtonRef}
                onClick={handleUsernameClick}
                className="cursor-pointer flex items-center gap-3
                        bg-white/5 backdrop-blur-md border border-white/10
                        rounded-xl px-4 py-2 hover:bg-white/10 transition-all"
            >
                <span className="text-sm text-white font-medium">
                {user.name} {user.surname}
                </span>
                <img
                src={profileImage}
                alt="User Profile"
                className="h-8 w-8 rounded-full object-cover ring-2 ring-white/20"
                />
            </div>
        </div>
        {showLogout && (
            <div
                ref={logoutDropdownRef}
                className="absolute right-8 top-14
                        bg-slate-700/90 backdrop-blur-md border border-slate-500/30
                        shadow-xl rounded-xl p-2 z-50"
            >
                <button
                onClick={handleLogout}
                className="w-full bg-slate-600 hover:bg-slate-700
                            text-white font-semibold px-6 py-2 rounded-lg transition-all"
                >
                Logout
                </button>
            </div>
        )}

      <div className="flex flex-col py-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-6xl mx-auto px-6 mt-2 mb-6">
          <div className="rounded-2xl p-5 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 transition-colors">
            <TodaysOrders 
              activeCount={todaysOrdersStats?.activeCount} 
              finishedCount={todaysOrdersStats?.finishedCount} 
            />
          </div>
          <div className="rounded-2xl p-5 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 transition-colors">
            <UpcomingReservations 
              reservationCount={upcomingReservationsCount ?? 0} 
            />
          </div>
          <div className="rounded-2xl p-5 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 transition-colors">
            <TodaysSales 
              salesAmount={todaysSales ?? 0} 
            />
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-6">
          <div className="h-px bg-gradient-to-r from-transparent via-slate-400/30 to-transparent"></div>
        </div>

        <div className="mt-6">
            <div className="flex flex-wrap justify-center gap-6 max-w-5xl mx-auto px-6 pb-8">
            {/* Orders */}
            <button
              onClick={() => navigate('/orders')}
              className="group rounded-2xl p-7 text-left
                         bg-gradient-to-br from-slate-600/20 to-slate-700/10 backdrop-blur-md 
                         border border-slate-500/20 hover:border-slate-400/40 hover:bg-slate-600/30
                         transition-all duration-300 w-full md:w-[calc(33.333%-1rem)]"
            >
              <div className="flex flex-col items-center text-center">
                <div className="bg-slate-500/30 p-4 rounded-2xl mb-4 group-hover:bg-slate-500/40 transition-colors">
                  <img
                    src={ordersImage}
                    alt="Orders"
                    className="w-10 h-10 filter brightness-0 invert opacity-90"
                  />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  Orders
                </h2>
                <p className="text-slate-300 mt-2 text-sm">
                  Manage today's orders and deliveries
                </p>
              </div>
            </button>

            {/* Reservations */}
            <button
              onClick={() => navigate('/reservations')}
              className="group rounded-2xl p-7 text-left
                         bg-gradient-to-br from-slate-600/20 to-slate-700/10 backdrop-blur-md 
                         border border-slate-500/20 hover:border-slate-400/40 hover:bg-slate-600/30
                         transition-all duration-300 w-full md:w-[calc(33.333%-1rem)]"
            >
              <div className="flex flex-col items-center text-center">
                <div className="bg-slate-500/30 p-4 rounded-2xl mb-4 group-hover:bg-slate-500/40 transition-colors">
                  <img
                    src={reservationsImage}
                    alt="Reservations"
                    className="w-10 h-10 filter brightness-0 invert opacity-90"
                  />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  Reservations
                </h2>
                <p className="text-slate-300 mt-2 text-sm">
                  View and manage upcoming bookings
                </p>
              </div>
            </button>

            {/* Taxes */}
            <button
              onClick={() => navigate('/taxes')}
              className="group rounded-2xl p-7 text-left
                         bg-gradient-to-br from-slate-600/20 to-slate-700/10 backdrop-blur-md 
                         border border-slate-500/20 hover:border-slate-400/40 hover:bg-slate-600/30
                         transition-all duration-300 w-full md:w-[calc(33.333%-1rem)]"
            >
              <div className="flex flex-col items-center text-center">
                <div className="bg-slate-500/30 p-4 rounded-2xl mb-4 group-hover:bg-slate-500/40 transition-colors">
                  <img
                    src={taxImage}
                    alt="Taxes"
                    className="w-10 h-10 filter brightness-0 invert opacity-90"
                  />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  Taxes
                </h2>
                <p className="text-slate-300 mt-2 text-sm">
                  Configure and manage tax settings
                </p>
              </div>
            </button>

            {/* Discounts */}
            <button
              onClick={() => navigate('/discounts')}
              className="group rounded-2xl p-7 text-left
                         bg-gradient-to-br from-slate-600/20 to-slate-700/10 backdrop-blur-md 
                         border border-slate-500/20 hover:border-slate-400/40 hover:bg-slate-600/30
                         transition-all duration-300 w-full md:w-[calc(33.333%-1rem)]"
            >
              <div className="flex flex-col items-center text-center">
                <div className="bg-slate-500/30 p-4 rounded-2xl mb-4 group-hover:bg-slate-500/40 transition-colors">
                  <img
                    src={discountsImage}
                    alt="Discounts"
                    className="w-10 h-10 filter brightness-0 invert opacity-90"
                  />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  Discounts
                </h2>
                <p className="text-slate-300 mt-2 text-sm">
                  Create and manage promotional offers
                </p>
              </div>
            </button>

            {/* Business */}
            <button
              onClick={() => navigate('/business')}
              className="group rounded-2xl p-7 text-left
                         bg-gradient-to-br from-slate-600/20 to-slate-700/10 backdrop-blur-md 
                         border border-slate-500/20 hover:border-slate-400/40 hover:bg-slate-600/30
                         transition-all duration-300 w-full md:w-[calc(33.333%-1rem)]"
            >
              <div className="flex flex-col items-center text-center">
                <div className="bg-slate-500/30 p-4 rounded-2xl mb-4 group-hover:bg-slate-500/40 transition-colors">
                  <img
                    src={staffImage}
                    alt="Business"
                    className="w-10 h-10 filter brightness-0 invert opacity-90"
                  />
                </div>
                <h2 className="text-xl font-semibold text-white">
                  Business  
                </h2>
                <p className="text-slate-300 mt-2 text-sm">
                  Manage Businesses and staff members
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OwnerHomePage
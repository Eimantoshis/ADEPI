export function UpcomingReservations({ reservationCount = 0 }) {
    return (
      <div className="w-full">
        <table className="min-w-full table-auto border-2 border-slate-500/30 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-slate-600/40">
              <th className="py-3 px-4 text-center text-sm font-semibold text-white">
                Upcoming Reservations
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-slate-700/20">
              <td className="py-6 px-4 text-sm text-center">
                <span className="text-2xl font-bold text-white">
                  {reservationCount}
                </span>
                <p className="text-slate-300 text-xs mt-1">reservations</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    )
  }
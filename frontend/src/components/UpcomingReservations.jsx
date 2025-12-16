export function UpcomingReservations({reservationCount = 0}) {
    return (
        <div className="w-full">
            <table className="min-w-full table-auto border-2">
                <thead>
                    <tr className="text-black">
                        <th className="py-2 px-4 text-center text-sm">Upcoming Reservations</th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="border-t-2">
                        <td className="py-1 px-3 text-sm text-center">{reservationCount}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}
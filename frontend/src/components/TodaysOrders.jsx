export function TodaysOrders({finishedCount = 0, activeCount = 0}) {
    return (
        <div className="w-full">
            <table className="min-w-full table-auto border-2">
                <thead>
                    <tr className="text-black">
                        <th colSpan="2" className="py-2 px-4 text-center text-sm">Today's Orders</th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="border-t-2">
                        <td className="py-1 px-3 text-sm border-r-2 w-1/2">Finished: {finishedCount}</td>
                        <td className="py-1 px-3 text-sm w-1/2">Active: {activeCount}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}
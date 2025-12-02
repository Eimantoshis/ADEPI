export function TodaysOrders() {
    return (
        <div className="w-full">
            <table className="min-w-full table-auto border-collapse">
                <thead>
                    <tr className="bg-blue-500 text-white">
                        <th colSpan="2" className="py-2 px-4 text-center text-sm">Today's Orders</th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="border-t border-gray-300">
                        <td className="py-1 px-3 text-sm">Finished: 15</td>
                        <td className="py-1 px-3 text-sm">Active: 7</td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}
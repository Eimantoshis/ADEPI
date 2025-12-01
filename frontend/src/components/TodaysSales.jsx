export function TodaysSales() {
    return (
        <div className="w-full">
            <table className="min-w-full table-auto border-collapse">
                <thead>
                    <tr className="bg-blue-500 text-white">
                        <th className="py-2 px-4 text-center text-sm">Today's Sales</th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="border-t border-gray-300">
                        <td className="py-1 px-3 text-sm text-center">2487.50</td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}
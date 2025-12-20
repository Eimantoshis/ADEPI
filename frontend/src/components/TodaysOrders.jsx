export function TodaysOrders({ finishedCount = 0, activeCount = 0 }) {
    return (
      <div className="w-full">
        <table className="min-w-full table-auto border-2 border-slate-500/30 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-slate-600/40">
              <th className="py-3 px-4 text-center text-sm font-semibold text-white">
                Today's Orders
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-slate-700/20">
              <td className="py-4 px-4">
                <div className="flex flex-col space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 text-sm">Finished:</span>
                    <span className="text-lg font-bold text-white">{finishedCount}</span>
                  </div>
                  <div className="h-px bg-slate-500/30"></div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 text-sm">Active:</span>
                    <span className="text-lg font-bold text-white">{activeCount}</span>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    )
  }
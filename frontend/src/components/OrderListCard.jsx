function formatTimeAgo(epochSeconds) {

  // paskui čia pakeisti su Order.DateTime, DABAR TOKS MOCK KINDA STUFF
  const now = Date.now();
  const diffMs = now - epochSeconds * 1000;
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes === 1) return "1 min ago";
  return `${diffMinutes} mins ago`;
}

export function OrderListCard({ order, onClick }) {
  const timeAgo = formatTimeAgo(order.placedAt);

  return (
    <div
      onClick={() => onClick(order.id)}
      className="mx-4 my-2 border border-black p-4 flex justify-between items-center cursor-pointer hover:bg-gray-100 transition"
    >
      <div>
        <div className="font-semibold">{order.tableName}</div>
        <div className="flex items-center text-sm text-gray-500 mt-1">
          <span className="mr-1">⏱</span>
          <span>{timeAgo}</span>
        </div>
      </div>

      <div className="font-semibold">{order.total.toFixed(2)}</div>
    </div>
  );
}

function formatTimeAgo(value) {
  const createdTime = new Date(value).getTime();

<<<<<<< HEAD
  //pakeista, kad pasaskyta, kada order buvo paskutini karta keista, manau labiau useful nei kada sukurtas order, kad zinotu pries kiek laiko ta stalo apklause
=======
>>>>>>> bac5e769b704489f833808998910dcc6326adbfd
  const now = Date.now();
  const diffMs = now - createdTime;
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes === 1) return "1 min ago";
  if (diffMinutes < 60) return `${diffMinutes} mins ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours === 1) return "1 hour ago";
  if (diffHours < 24) return `${diffHours} hours ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "1 day ago";
  return `${diffDays} days ago`;
}

export function OrderListCard({ order, onClick }) {
  const timeAgo = formatTimeAgo(order.createdAt);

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

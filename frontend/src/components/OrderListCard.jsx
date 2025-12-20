function formatTimeAgo(value) {
  const createdTime = new Date(value).getTime();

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
      className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 cursor-pointer hover:bg-slate-600/20 transition"
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-semibold text-white mb-1">{order.tableName}</h3>
          {order.user && 
            <p className="text-sm text-slate-300 mb-1">
              Handled by: {order.user.name} {order.user.surname}
            </p>
          }
          <p className="flex items-center text-sm text-slate-400">
            <span className="mr-1">⏱</span>
            <span>{timeAgo}</span>
          </p>
        </div>

        <div className="text-right">
          {order.status &&
            <span className="text-sm text-slate-300 block mb-1">Status: {order.status}</span>
          }
          <p className="text-2xl font-bold text-white">{order.total.toFixed(2)} €</p>
        </div>
      </div>
    </div>
  );
}
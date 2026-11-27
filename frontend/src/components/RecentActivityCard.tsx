import { Clock, ArrowRight } from "lucide-react";

export interface ActivityItem {
  id: string;
  text: string;
  timestamp: string;
}

interface RecentActivityCardProps {
  activities?: ActivityItem[];
  onSeeAll?: () => void;
}

const DEFAULT_ACTIVITIES: ActivityItem[] = [
  {
    id: "1",
    text: "You analyzed a resume",
    timestamp: "2 hours ago",
  },
  {
    id: "2",
    text: "You viewed career insights",
    timestamp: "1 day ago",
  },
  {
    id: "3",
    text: "You completed an interview practice quiz",
    timestamp: "2 days ago",
  },
];

export function RecentActivityCard({
  activities = DEFAULT_ACTIVITIES,
  onSeeAll,
}: RecentActivityCardProps) {
  const items = activities.length > 0 ? activities : DEFAULT_ACTIVITIES;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900 tracking-tight">
            Recent Activity
          </h3>
        </div>
        <button
          type="button"
          onClick={onSeeAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition cursor-pointer"
        >
          <span>See All</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Activity Timeline List */}
      <div className="mt-4 space-y-4">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <div key={item.id} className="relative flex items-center justify-between">
              {/* Bullet and Text */}
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center">
                  <div className="h-2 w-2 rounded-full bg-indigo-600 ring-4 ring-indigo-50" />
                  {!isLast && (
                    <div className="absolute top-2 w-[1.5px] h-6 bg-slate-100 -z-10" />
                  )}
                </div>
                <span className="text-xs font-medium text-slate-700">
                  {item.text}
                </span>
              </div>

              {/* Timestamp */}
              <span className="text-xs text-slate-400 whitespace-nowrap pl-4">
                {item.timestamp}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

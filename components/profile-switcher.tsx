"use client";

import { useTransition } from "react";
import { switchUserAction, seedDatabaseAction } from "@/app/actions";
import { User as UserIcon, RefreshCw, AlertCircle } from "lucide-react";

interface ProfileSwitcherProps {
  users: {
    id: string;
    name: string;
    role: string;
  }[];
  activeUserId: string;
}

export default function ProfileSwitcher({ users, activeUserId }: ProfileSwitcherProps) {
  const [isPending, startTransition] = useTransition();

  const handleSwitch = (userId: string) => {
    startTransition(async () => {
      await switchUserAction(userId);
    });
  };

  const handleReset = () => {
    if (confirm("Are you sure you want to reset and re-seed the SQLite database with default test data?")) {
      startTransition(async () => {
        const res = await seedDatabaseAction();
        if (res.success) {
          alert("Database reset and seeded!");
        } else {
          alert("Failed to reset database: " + res.error);
        }
      });
    }
  };

  const activeUser = users.find((u) => u.id === activeUserId);

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-white/95 backdrop-blur-md border border-zinc-200 shadow-xl rounded-2xl p-4 max-w-sm w-80 text-zinc-900 transition-all duration-300">
      <div className="flex items-center justify-between mb-3 border-b border-zinc-100 pb-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Developer Console</h4>
        </div>
        <button
          onClick={handleReset}
          disabled={isPending}
          className="flex items-center gap-1 text-[11px] font-medium text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-1 rounded transition-colors disabled:opacity-50"
          title="Reset SQLite database to original state"
        >
          <RefreshCw className={`w-3 h-3 ${isPending ? "animate-spin" : ""}`} />
          Reset DB
        </button>
      </div>

      <div className="mb-3 bg-zinc-50 rounded-xl p-3 border border-zinc-100">
        <div className="text-[11px] text-zinc-400 font-medium">ACTIVE PERSONA</div>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-sm">
            {activeUser?.name.charAt(0) || "U"}
          </div>
          <div>
            <div className="font-semibold text-sm text-zinc-800">{activeUser?.name}</div>
            <div className="text-xs text-zinc-500 flex items-center gap-1 font-medium capitalize">
              <span className={`w-1.5 h-1.5 rounded-full ${activeUser?.role === "STUDENT" ? "bg-indigo-500" : "bg-purple-500"}`} />
              {activeUser?.role.toLowerCase()}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-[11px] text-zinc-400 font-medium px-1 mb-1">SWAP TO PERSONA:</div>
        {users.map((user) => {
          const isActive = user.id === activeUserId;
          return (
            <button
              key={user.id}
              onClick={() => !isActive && handleSwitch(user.id)}
              disabled={isPending || isActive}
              className={`w-full flex items-center justify-between text-left px-3 py-2 rounded-xl text-xs transition-all duration-200 border ${
                isActive
                  ? "bg-indigo-50/50 border-indigo-100 text-indigo-900 font-medium pointer-events-none"
                  : "bg-white border-zinc-100 text-zinc-600 hover:bg-zinc-50 hover:border-zinc-200 active:scale-[0.98]"
              }`}
            >
              <div className="flex items-center gap-2">
                <UserIcon className={`w-3.5 h-3.5 ${isActive ? "text-indigo-500" : "text-zinc-400"}`} />
                <span>
                  {user.name} <span className="text-[10px] text-zinc-400 capitalize">({user.role.toLowerCase()})</span>
                </span>
              </div>
              {isActive && (
                <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  Active
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

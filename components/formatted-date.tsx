"use client";

import { useEffect, useState } from "react";

export default function FormattedDate({ date }: { date: Date | string }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <span className="text-[10px] text-zinc-400">...</span>;
  }

  try {
    return (
      <span className="text-[10px] text-zinc-400 font-medium">
        {new Date(date).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </span>
    );
  } catch (e) {
    return <span className="text-[10px] text-zinc-400 font-medium">Invalid date</span>;
  }
}

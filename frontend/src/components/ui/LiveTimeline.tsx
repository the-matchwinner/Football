import { useMemo } from "react";
import { Clock, ShieldAlert, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import type { StadiumState } from "../../types";

interface LiveTimelineProps {
  stadiumState: StadiumState;
}

interface TimelineEvent {
  time: string;
  message: string;
  type: "critical" | "warning" | "info" | "success";
  rawTime: Date;
}

export function LiveTimeline({ stadiumState }: LiveTimelineProps) {
  // Generate chronological events dynamically based on current time
  const timelineEvents = useMemo(() => {
    const events: TimelineEvent[] = [];
    const now = new Date();

    const getRelativeTime = (secondsAgo: number): { timeString: string; dateObj: Date } => {
      const d = new Date(now.getTime() - secondsAgo * 1000);
      const pad = (n: number) => String(n).padStart(2, "0");
      return {
        timeString: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
        dateObj: d
      };
    };

    // 1. Baseline startup (300s ago)
    const start = getRelativeTime(300);
    events.push({
      time: start.timeString,
      message: "Stadium gates opened for spectator entry.",
      type: "info",
      rawTime: start.dateObj
    });

    const sweep = getRelativeTime(260);
    events.push({
      time: sweep.timeString,
      message: "Pre-match security sweeps completed and cleared.",
      type: "success",
      rawTime: sweep.dateObj
    });

    // 2. Transport delays (180s ago)
    stadiumState.transport.forEach((t, idx) => {
      if (t.delay_minutes > 15) {
        const evTime = getRelativeTime(180 - idx * 2);
        events.push({
          time: evTime.timeString,
          message: `Transit Delay: ${t.id.replace(/_/g, " ")} reported ${t.delay_minutes}min delay.`,
          type: "critical",
          rawTime: evTime.dateObj
        });
      } else if (t.delay_minutes > 0) {
        const evTime = getRelativeTime(160 - idx * 2);
        events.push({
          time: evTime.timeString,
          message: `Transit alert: ${t.id.replace(/_/g, " ")} is running with ${t.delay_minutes}min delay.`,
          type: "warning",
          rawTime: evTime.dateObj
        });
      }
    });

    // 3. Gate Capacity exceeding (120s ago)
    stadiumState.gates.forEach((g, idx) => {
      if (g.capacity_percent > 75) {
        const evTime = getRelativeTime(120 - idx * 5);
        events.push({
          time: evTime.timeString,
          message: `Flow warning: ${g.name.split(" - ")[0]} exceeded critical capacity threshold (${g.capacity_percent}%).`,
          type: "critical",
          rawTime: evTime.dateObj
        });
      } else if (g.capacity_percent > 55) {
        const evTime = getRelativeTime(100 - idx * 5);
        events.push({
          time: evTime.timeString,
          message: `Increasing pressure: ${g.name.split(" - ")[0]} occupancy reaching ${g.capacity_percent}%.`,
          type: "warning",
          rawTime: evTime.dateObj
        });
      }
    });

    // 4. Accessibility & Incidents (90s ago)
    stadiumState.accessibility.forEach((a, idx) => {
      if (a.incident_reported) {
        const evTime = getRelativeTime(90 - idx * 3);
        events.push({
          time: evTime.timeString,
          message: `Accessibility blockade: ${a.location} is blocked. Details: ${a.details}`,
          type: "critical",
          rawTime: evTime.dateObj
        });
      }
    });

    stadiumState.incidents.forEach((i, idx) => {
      const evTime = getRelativeTime(80 - idx * 4);
      events.push({
        time: evTime.timeString,
        message: `Incident reported: [${i.severity.toUpperCase()}] ${i.details} (${i.status}).`,
        type: i.severity === "critical" || i.severity === "high" ? "critical" : "warning",
        rawTime: evTime.dateObj
      });
    });

    // 5. Coordinated AI Response & Redirect activations (40s and 25s ago)
    const hasIssues = stadiumState.incidents.length > 0 || stadiumState.gates.some((g) => g.capacity_percent > 75);
    if (hasIssues) {
      const evTime1 = getRelativeTime(45);
      events.push({
        time: evTime1.timeString,
        message: "AI Decision Engine generated re-routing recommendations.",
        type: "info",
        rawTime: evTime1.dateObj
      });

      const evTime2 = getRelativeTime(30);
      events.push({
        time: evTime2.timeString,
        message: "Redirection detour path activated. In-world routing arrows live.",
        type: "success",
        rawTime: evTime2.dateObj
      });

      const evTime3 = getRelativeTime(10);
      events.push({
        time: evTime3.timeString,
        message: "Spectator pressure decreasing. Redirection flow balance in progress.",
        type: "success",
        rawTime: evTime3.dateObj
      });
    } else {
      const evTime = getRelativeTime(45);
      events.push({
        time: evTime.timeString,
        message: "Crowd entry flows nominal across all security zones.",
        type: "success",
        rawTime: evTime.dateObj
      });
    }

    // Sort events by chronological order (oldest to newest)
    return events.sort((a, b) => a.rawTime.getTime() - b.rawTime.getTime());
  }, [stadiumState]);

  const getEventIcon = (type: TimelineEvent["type"]) => {
    switch (type) {
      case "critical":
        return <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />;
      case "warning":
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />;
      case "success":
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;
      default:
        return <Info className="w-3.5 h-3.5 text-cyan-500" />;
    }
  };

  const getEventBorder = (type: TimelineEvent["type"]) => {
    switch (type) {
      case "critical":
        return "border-rose-500/20 bg-rose-500/5 text-rose-350";
      case "warning":
        return "border-amber-500/20 bg-amber-500/5 text-amber-350";
      case "success":
        return "border-emerald-500/20 bg-emerald-500/5 text-emerald-350";
      default:
        return "border-cyan-500/20 bg-cyan-500/5 text-cyan-350";
    }
  };

  return (
    <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-800">
        <Clock className="w-4 h-4 text-cyan-400" />
        <h3 className="text-xs font-mono font-bold tracking-wider text-slate-300 uppercase">
          Live Operations Terminal Log
        </h3>
      </div>
      <div className="max-h-[170px] overflow-y-auto space-y-1.5 pr-1 custom-scrollbar font-mono text-[10px]">
        {timelineEvents.map((event, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2 py-1 px-1.5 rounded border transition-all ${getEventBorder(
              event.type
            )}`}
          >
            <span className="text-slate-500 font-bold shrink-0">{event.time}</span>
            <span className="shrink-0 mt-0.5">{getEventIcon(event.type)}</span>
            <span className="font-mono leading-relaxed">{event.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

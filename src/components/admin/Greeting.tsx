import { connection } from "next/server";

function lagosNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return {
    hour: Number(parts.hour),
    date: `${parts.weekday}, ${parts.day} ${parts.month}`,
  };
}

/** "Good morning" and today's date in Abuja. Worked out on every visit. */
export async function Greeting() {
  await connection();
  const { hour, date } = lagosNow();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <h1 className="font-display text-[28px] leading-tight font-extrabold md:text-[32px]">
        {greeting}
      </h1>
      <p className="text-[15px] text-muted">{date} · Sample figures for layout only</p>
    </div>
  );
}

export function GreetingFallback() {
  return (
    <div>
      <div className="font-display text-[28px] leading-tight font-extrabold md:text-[32px]">
        Hello
      </div>
      <p className="text-[15px] text-muted">Sample figures for layout only</p>
    </div>
  );
}

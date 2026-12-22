import { useEffect, useState } from "react";
export function Alerts({
  request,
  token,
}: {
  request: (s: string, t?: string, b?: unknown) => Promise<{ publicKey?: string; active: boolean }>;
  token: string;
}) {
  const [key, set] = useState(""),
    [active, enable] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  useEffect(() => {
    let live = true;
    if (!("PushManager" in window && "serviceWorker" in navigator && "Notification" in window))
      return;
    async function start() {
      const { publicKey } = await request("alerts");
      if (!publicKey) return;
      const reg = await navigator.serviceWorker.ready;
      const device = await reg.pushManager.getSubscription();
      const current = device
        ? (await request("alerts", token, { action: "status", device })).active
        : false;
      if (live) {
        set(publicKey);
        enable(current);
      }
    }
    void start().catch(() => {});
    return () => {
      live = false;
    };
  }, [request, token]);
  if (!key) return null;
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        aria-pressed={active}
        onClick={async () => {
          wait(true);
          warn("");
          try {
            if (!active && (await Notification.requestPermission()) !== "granted") throw Error();
            const reg = await navigator.serviceWorker.ready;
            const device =
              (await reg.pushManager.getSubscription()) ??
              (active
                ? null
                : await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: key,
                  }));
            enable(
              device
                ? (
                    await request("alerts", token, {
                      action: active ? "disable" : "enable",
                      device,
                    })
                  ).active
                : false,
            );
          } catch {
            warn("Unable to update alerts. Check browser permissions.");
          } finally {
            wait(false);
          }
        }}
      >
        {active ? "Disable wicket alerts" : "Enable wicket alerts"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

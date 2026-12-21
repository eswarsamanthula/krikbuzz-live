export function connect(
  room: string,
  last: number,
  onEvent: (event: Record<string, unknown>) => void,
  status: (label: string) => void,
) {
  let stop = false,
    attempt = 0,
    timer = 0;
  let socket: WebSocket | undefined;
  function open() {
    if (stop) return;
    status(navigator.onLine ? "Connecting" : "Offline");
    const s = new WebSocket(
      location.origin.replace(/^http/, "ws") + "/ws?matchId=" + room + "&since=" + last,
    );
    socket = s;
    let watchdog = window.setTimeout(() => s.close(), 9000);
    s.onopen = () => status("Catching up");
    s.onmessage = ({ data }) => {
      const event = JSON.parse(data);
      if (event.type === "ball") {
        if (event.seq <= last) return;
        if (event.seq !== last + 1) {
          s.close();
          return;
        }
        last = event.seq;
        attempt = 0;
        clearTimeout(watchdog);
        watchdog = window.setTimeout(() => {
          status("Stale");
          s.close();
        }, 10000);
        status(Date.now() - event.at > 4000 ? "Catching up" : "Live");
      }
      onEvent(event);
    };
    s.onclose = () => {
      clearTimeout(watchdog);
      if (stop) return;
      status(navigator.onLine ? "Reconnecting" : "Offline");
      timer = window.setTimeout(open, Math.min(8000, 300 * 2 ** attempt++) + Math.random() * 300);
    };
  }
  open();
  return () => {
    stop = true;
    clearTimeout(timer);
    socket?.close();
  };
}

import { useCallback, useEffect, useRef, useState } from "react";
import { makeId } from "../lib/catalog";

export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((title, detail = "", tone = "default") => {
    const id = makeId("toast");
    setToasts((current) => [...current, { id, title, detail, tone }]);

    const timer = setTimeout(() => dismissToast(id), 3200);
    timers.current.set(id, timer);
    return id;
  }, [dismissToast]);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);

  return { toasts, pushToast, dismissToast };
}

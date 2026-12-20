import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { HOME_KEY, type HomeData } from "@/home/model";

import { drawWidget, widgetAvailable } from ".";
import { toRows } from "./day";
import { onWidgetWrite } from "./events";

/** Monté une fois le compte prêt : le widget suit l'accueil, et l'accueil suit le widget. */
export function WidgetSync() {
  const client = useQueryClient();

  useEffect(() => {
    if (!widgetAvailable) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last = "";
    const draw = () => {
      const data = client.getQueryData<HomeData>(HOME_KEY);
      if (!data) return;
      const rows = toRows(data);
      const key = JSON.stringify(rows);
      if (key === last) return;
      last = key;
      drawWidget({ status: "ready", rows });
    };
    draw();
    const unsubscribe = client.getQueryCache().subscribe((event) => {
      if (event.type !== "updated" || event.query.queryKey[0] !== HOME_KEY[0])
        return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(draw, 400);
    });
    const off = onWidgetWrite(() => {
      last = "";
      for (const key of ["home", "routines", "sport", "cards", "progress"])
        void client.invalidateQueries({ queryKey: [key] });
    });
    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
      off();
    };
  }, [client]);

  return null;
}

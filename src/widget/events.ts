/** Une coche faite depuis le widget : l'app, si elle est ouverte derrière, se recharge. */
let listener: (() => void) | null = null;

export const notifyWrite = () => listener?.();

export function onWidgetWrite(next: () => void) {
  listener = next;
  return () => {
    if (listener === next) listener = null;
  };
}

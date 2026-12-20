import { useWorkoutDone } from "@/home/model";
import { useSportT } from "@/i18n/sport-messages";
import { useSportSessionT } from "@/i18n/sport-session-messages";
import { useTheme } from "@/theme/theme";
import { DoneBar } from "@/ui/done-bar";

/**
 * La séance se fait hors de l'app : ici, on dit seulement qu'elle est faite (et on peut se
 * reprendre). `done` : déjà cochée aujourd'hui.
 */
export function SessionDone({ id, done }: { id: string; done: boolean }) {
  const t = useSportT();
  const own = useSportSessionT();
  const { colors } = useTheme();
  const toggle = useWorkoutDone();
  return (
    <DoneBar
      done={done}
      color={colors.sport}
      action={own.did}
      doneLabel={t.card.done}
      undoLabel={own.undo}
      error={toggle.isError ? t.session.error : null}
      loading={toggle.isPending}
      onToggle={(next) => toggle.mutate({ id, done: next })}
    />
  );
}

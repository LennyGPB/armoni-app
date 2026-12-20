import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Keyboard, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

import { ActionCard } from "@/dump/action-card";
import { Attached, CaptureRow, Looking } from "@/dump/capture";
import { EditSheet } from "@/dump/edit-sheet";
import { takeIncoming, type Incoming } from "@/dump/incoming";
import {
  icu,
  MAX_INPUT_LENGTH,
  useDumpT,
  type CreateDumpResult,
  type DumpAction,
  type ModuleSuggestion,
} from "@/dump/model";
import { ModuleOffers } from "@/dump/module-offer";
import type { SharedLink } from "@/dump/page";
import {
  CameraDenied,
  photoAvailable,
  takePhoto,
  type Photo,
} from "@/dump/photo";
import { deviceTimeZone } from "@/i18n";
import { useCaptureT } from "@/i18n/capture-messages";
import { api, ApiError } from "@/lib/api";
import { takeHandOff } from "@/lib/handoff";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import { Droplets } from "@/ui/droplets";
import { Entity } from "@/ui/entity";
import { CheckIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { useTheme } from "@/theme/theme";
import { SheetScreen } from "@/ui/sheet-screen";
import { useDictation, voiceAvailable } from "@/voice/use-dictation";
import { VoiceDrop } from "@/voice/voice-drop";

type Phase =
  | { kind: "compose" }
  | {
      kind: "review";
      dumpId: string;
      actions: DumpAction[];
      dropped: number;
      modules: ModuleSuggestion[];
    }
  | { kind: "empty"; modules: ModuleSuggestion[] }
  | { kind: "done"; count: number };

const AI_TIMEOUT = 45_000;

/** Ce qu'on confie : des mots, et parfois une photo ou un lien partagé. */
type Source = { text: string; photo: Photo | null; link: SharedLink | null };

/**
 * Le dump : on dit ou on écrit tout ce qu'on a en tête, Armoni range, on valide.
 * `voice` (bouton central) : elle écoute dès l'ouverture.
 * Une photo, ou ce qu'une autre app partage (`shared`), est rangée tout de suite.
 * Rien n'est perdu : texte, photo et lien restent dans la feuille en cas d'erreur.
 */
export default function DumpScreen() {
  // Nouveau partage alors que la feuille est ouverte : elle repart de zéro.
  const { shared } = useLocalSearchParams<{ shared?: string }>();
  return <DumpSheet key={shared ?? ""} />;
}

function DumpSheet() {
  const t = useDumpT();
  const tc = useCaptureT();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  // Depuis le check-in du soir : texte déjà écrit, rangé tout de suite, puis relié au check-in.
  const params = useLocalSearchParams<{
    text?: string;
    checkin?: string;
    voice?: string;
    shared?: string;
  }>();
  const spoken = voiceAvailable && params.voice === "1";
  const [text, setText] = useState(params.text ?? "");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [link, setLink] = useState<SharedLink | null>(null);
  const [receiving, setReceiving] = useState(Boolean(params.shared));
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "compose" });
  const [editing, setEditing] = useState<DumpAction | null>(null);
  const voice = useDictation((value) =>
    setText(value.slice(0, MAX_INPUT_LENGTH)),
  );

  // Dump en attente de validation : annulé si la feuille se ferme sans valider.
  const pendingId = useRef<string | null>(null);
  const closed = useRef(false);
  useEffect(() => {
    pendingId.current = phase.kind === "review" ? phase.dumpId : null;
  }, [phase]);
  useEffect(
    () => () => {
      closed.current = true;
      if (pendingId.current) void cancel(pendingId.current);
    },
    [],
  );

  const analyze = useMutation({
    mutationFn: (source: Source) =>
      api<CreateDumpResult>("/dump", {
        method: "POST",
        body: {
          text: source.text || undefined,
          photo: source.photo?.base64,
          link: source.link ?? undefined,
          timeZone: deviceTimeZone,
        },
        timeout: AI_TIMEOUT,
      }),
    onSuccess: (result) => {
      // Feuille fermée pendant l'analyse : rien ne reste en attente.
      if (closed.current) return void cancel(result.dumpId);
      if (params.checkin && /^[a-z0-9]+$/i.test(params.checkin))
        void api(`/checkin/${params.checkin}/dump`, {
          method: "POST",
          body: { dumpId: result.dumpId },
        }).catch(() => {});
      setPhase(
        result.actions.length > 0
          ? {
              kind: "review",
              dumpId: result.dumpId,
              actions: result.actions,
              dropped: result.dropped,
              modules: result.moduleSuggestions,
            }
          : { kind: "empty", modules: result.moduleSuggestions },
      );
    },
  });

  const confirm = useMutation({
    mutationFn: ({
      dumpId,
      actions,
    }: {
      dumpId: string;
      actions: DumpAction[];
    }) =>
      api<{ count: number; profileUpdates: number }>(
        `/dump/${dumpId}/confirm`,
        {
          method: "POST",
          body: { actions },
        },
      ),
    onSuccess: (result) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void queryClient.invalidateQueries();
      setPhase({ kind: "done", count: result.count + result.profileUpdates });
    },
  });

  // Réussite montrée, puis on ferme (annulé si la feuille l'est déjà).
  const finished = phase.kind === "done";
  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(() => router.back(), 1400);
    return () => clearTimeout(timer);
  }, [finished]);

  const trimmed = text.trim();
  const attached = photo !== null || link !== null;
  const busy = analyze.isPending || confirm.isPending;
  const error = analyze.error ?? confirm.error;

  function errorMessage(err: Error) {
    const code = err instanceof ApiError ? err.code : "unknown";
    if (code === "photo_quota") return tc.errors.photo_quota;
    if (code === "too_long")
      return icu(t.errors.too_long, { max: MAX_INPUT_LENGTH });
    return (t.errors as Record<string, string>)[code] ?? t.errors.unknown;
  }

  function run() {
    if ((!trimmed && !attached) || busy) return;
    voice.cancel();
    confirm.reset();
    setCaptureError(null);
    analyze.mutate({ text: trimmed, photo, link });
  }

  /** Photo prise ou choisie : rangée aussitôt, avec ce qui est déjà écrit. */
  async function pick(from: "camera" | "library") {
    voice.cancel();
    Keyboard.dismiss();
    setCaptureError(null);
    try {
      const taken = await takePhoto(from);
      if (!taken || closed.current) return;
      setPhoto(taken);
      setLink(null);
      confirm.reset();
      analyze.mutate({ text: trimmed, photo: taken, link: null });
    } catch (err) {
      setCaptureError(
        err instanceof CameraDenied ? tc.errors.denied : tc.errors.failed,
      );
    }
  }

  /** Partagé depuis une autre app : lu par le téléphone, puis rangé. */
  function receive(incoming: Incoming | null) {
    if (closed.current) return;
    // Android rejoue le dernier partage en rouvrant l'app : déjà rangé, on laisse l'accueil.
    if (!incoming) return router.back();
    setReceiving(false);
    const source: Source = {
      text: incoming.text.slice(0, MAX_INPUT_LENGTH),
      photo: incoming.photo ?? null,
      link: incoming.link ?? null,
    };
    setText(source.text);
    setPhoto(source.photo);
    setLink(source.link);
    analyze.mutate(source);
  }

  useEffect(() => {
    if (params.text?.trim() && takeHandOff(params.text))
      analyze.mutate({ text: params.text.trim(), photo: null, link: null });
    else if (params.shared)
      takeIncoming()
        .then(receive)
        .catch(() => {
          if (closed.current) return;
          setReceiving(false);
          setCaptureError(tc.errors.failed);
        });
    else if (spoken) void voice.start("");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l’ouverture
  }, []);

  function backToText() {
    if (phase.kind === "review") void cancel(phase.dumpId);
    analyze.reset();
    confirm.reset();
    setPhase({ kind: "compose" });
  }

  /** Module activé depuis une suggestion : on relance le rangement du même texte. */
  function onModuleEnabled() {
    if (phase.kind === "review") void cancel(phase.dumpId);
    analyze.mutate({ text: trimmed, photo, link });
  }

  function setActions(actions: DumpAction[]) {
    if (phase.kind === "review") setPhase({ ...phase, actions });
  }

  const title =
    phase.kind === "review"
      ? t.reviewTitle
      : phase.kind === "done"
        ? ""
        : t.title;

  const looking = analyze.isPending || receiving;
  const waiting = looking || phase.kind === "done";
  const message = error ? errorMessage(error) : captureError;
  const back = attached ? tc.addWord : t.editText;
  const voiceDrop = voiceAvailable ? (
    <VoiceDrop
      listening={voice.listening}
      error={voice.error}
      volume={voice.volume}
      onPress={() => {
        if (voice.listening) return voice.stop();
        Keyboard.dismiss();
        void voice.start(text);
      }}
    />
  ) : null;
  const actions =
    phase.kind === "compose" ? (
      <>
        {photoAvailable || voiceDrop ? (
          <View className="pb-2">
            {photoAvailable ? (
              <CaptureRow onPick={(from) => void pick(from)}>
                {voiceDrop}
              </CaptureRow>
            ) : (
              voiceDrop
            )}
          </View>
        ) : null}
        <LiquidButton
          label={t.submit}
          disabled={!trimmed && !attached}
          onPress={run}
        />
      </>
    ) : phase.kind === "review" ? (
      <>
        <LiquidButton
          label={t.confirmAll}
          disabled={phase.actions.length === 0}
          loading={confirm.isPending}
          onPress={() =>
            confirm.mutate({
              dumpId: phase.dumpId,
              actions: phase.actions,
            })
          }
        />
        <Button
          label={back}
          variant="ghost"
          disabled={busy}
          onPress={backToText}
        />
      </>
    ) : (
      <Button label={back} variant="secondary" onPress={backToText} />
    );

  return (
    <SheetScreen
      tall={!waiting && phase.kind === "review"}
      footer={waiting ? null : <View className="gap-2">{actions}</View>}
    >
      {looking ? (
        <Animated.View entering={FadeIn} className="items-center gap-8 py-24">
          {photo ? <Looking photo={photo} /> : <Entity size="lg" lively />}
          <Text className="text-base text-soft">
            {photo ? tc.looking : link || receiving ? tc.reading : t.analyzing}
          </Text>
        </Animated.View>
      ) : phase.kind === "done" ? (
        <Animated.View entering={FadeIn} className="items-center gap-6 py-24">
          <Animated.View entering={ZoomIn.springify().damping(12)}>
            <Droplets
              size={128}
              color={colors.accent}
              count={14}
              reach={0.6}
              delay={180}
            />
            <Entity size="lg" lively>
              <CheckIcon
                size={44}
                color="rgba(255,255,255,0.92)"
                strokeWidth={2.4}
              />
            </Entity>
          </Animated.View>
          <Text className="font-display text-2xl text-fg">
            {icu(t.toast, { count: phase.count })}
          </Text>
        </Animated.View>
      ) : (
        <ScrollView
          contentContainerClassName="gap-5 px-6 pb-6 pt-8"
          keyboardShouldPersistTaps="handled"
        >
          <Text className="font-display text-2xl tracking-tight text-fg">
            {title}
          </Text>

          {message ? (
            <Animated.View
              entering={FadeInDown}
              className="rounded-2xl bg-danger/10 px-4 py-3"
            >
              <Text className="text-sm text-danger">{message}</Text>
            </Animated.View>
          ) : null}

          {phase.kind === "compose" ? (
            <View className="gap-2">
              {attached ? (
                <Attached
                  photo={photo}
                  link={link}
                  onRemove={() => {
                    setPhoto(null);
                    setLink(null);
                    analyze.reset();
                  }}
                />
              ) : null}
              <BareInput
                accessibilityLabel={t.inputLabel}
                value={text}
                onChangeText={(value) => {
                  // Le champ répète aussi ce que la voix vient d'y écrire.
                  if (value === text) return;
                  voice.cancel();
                  setText(value);
                }}
                onFocus={voice.stop}
                maxLength={MAX_INPUT_LENGTH}
                placeholder={attached ? tc.hint : t.placeholder}
                multiline
                autoFocus={!spoken && !params.shared}
              />
              {text.length > MAX_INPUT_LENGTH * 0.9 ? (
                <Text className="self-end text-xs text-danger">
                  {icu(t.counter, {
                    count: text.length,
                    max: MAX_INPUT_LENGTH,
                  })}
                </Text>
              ) : null}
            </View>
          ) : phase.kind === "empty" ? (
            phase.modules.length > 0 ? (
              <View className="gap-4">
                <Text className="text-base text-soft">
                  {t.moduleOffer.intro}
                </Text>
                <ModuleOffers
                  suggestions={phase.modules}
                  onEnabled={onModuleEnabled}
                />
              </View>
            ) : (
              <View className="items-center gap-6 py-8">
                <Entity size="md" />
                <Text className="text-center text-base text-soft">
                  {attached ? tc.nothing : t.empty}
                </Text>
              </View>
            )
          ) : (
            <View className="gap-3">
              <Text className="text-sm text-soft">{t.reviewHint}</Text>
              {phase.modules.length > 0 ? (
                <ModuleOffers
                  suggestions={phase.modules}
                  onEnabled={onModuleEnabled}
                />
              ) : null}
              {phase.actions.map((action, index) => (
                <ActionCard
                  key={action.id}
                  action={action}
                  index={index}
                  onEdit={() => setEditing(action)}
                  onRemove={() =>
                    setActions(phase.actions.filter((a) => a.id !== action.id))
                  }
                />
              ))}
              {phase.actions.length === 0 ? (
                <Text className="py-6 text-center text-base text-soft">
                  {t.allDeleted}
                </Text>
              ) : null}
              {phase.dropped > 0 ? (
                <Text className="text-sm text-muted">
                  {icu(t.dropped, { count: phase.dropped })}
                </Text>
              ) : null}
            </View>
          )}
        </ScrollView>
      )}

      <EditSheet
        action={editing}
        onClose={() => setEditing(null)}
        onSave={(next) => {
          if (phase.kind === "review") {
            setActions(phase.actions.map((a) => (a.id === next.id ? next : a)));
          }
          setEditing(null);
        }}
      />
    </SheetScreen>
  );
}

function cancel(dumpId: string) {
  return api(`/dump/${dumpId}/cancel`, { method: "POST" }).catch(
    () => undefined,
  );
}

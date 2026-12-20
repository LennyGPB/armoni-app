import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Share, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { shareMessages } from "@/i18n/share-messages";
import { rpc, rpcOk } from "@/lib/rpc";
import { Button } from "@/ui/button";
import { BareInput } from "@/ui/chips";
import { GlassSheet } from "@/ui/glass-sheet";
import { FoodIcon } from "@/ui/icons";
import { LiquidButton } from "@/ui/liquid-button";
import { ToneBlock } from "@/ui/tone-block";

import { fmt } from "../life";
import type { CouplePage } from "./model";

/** Rejoindre ou quitter change la liste, les repas, l'accueil (module allumé) et la page Couple. */
function useShareMutation<V = void, R = void>(run: (vars: V) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () =>
      Promise.all(
        ["couple", "food", "home", "cards"].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });
}

/** Code lisible à voix haute : « ABCD 2345 ». */
const spaced = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;

/** Courses et repas à deux : inviter, rejoindre, ou arrêter. */
export function ShareBlock({ data }: { data: CouplePage }) {
  const t = shareMessages();
  const [sheet, setSheet] = useState<"invite" | "join" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const invite = useShareMutation(() => rpcOk("couple", "inviteAction"));
  const leave = useShareMutation(() => rpcOk("couple", "leaveAction"));
  const { shared, partner } = data;
  const code = data.invite?.code;
  const open = () =>
    code
      ? setSheet("invite")
      : invite.mutate(undefined, { onSuccess: () => setSheet("invite") });
  return (
    <ToneBlock tone="couple" icon={FoodIcon} title={t.title}>
      <View className="gap-3 pb-2">
        <Text className="text-base leading-6 text-soft">
          {shared
            ? partner
              ? fmt(t.with, { name: partner })
              : t.withSomeone
            : code
              ? t.waiting
              : t.body}
        </Text>
        <Button
          variant="secondary"
          label={shared ? t.openList : code ? t.show : t.invite}
          loading={invite.isPending}
          onPress={() => (shared ? router.push("/food/shopping") : open())}
        />
        {shared || code ? (
          <Quiet
            danger={confirm}
            label={shared ? (confirm ? t.stopConfirm : t.stop) : t.cancel}
            disabled={leave.isPending}
            onPress={() => {
              if (shared && !confirm) return setConfirm(true);
              leave.mutate(undefined, { onSuccess: () => setConfirm(false) });
            }}
          />
        ) : (
          <Quiet label={t.haveCode} onPress={() => setSheet("join")} />
        )}
        {invite.isError || leave.isError ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {t.error}
          </Text>
        ) : null}
      </View>
      {sheet === "invite" && code ? (
        <InviteSheet code={code} onClose={() => setSheet(null)} />
      ) : null}
      {sheet === "join" ? <JoinSheet onClose={() => setSheet(null)} /> : null}
    </ToneBlock>
  );
}

function Quiet({
  label,
  danger = false,
  disabled = false,
  onPress,
}: {
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      className="items-center py-1.5 active:opacity-60"
    >
      <Text
        className={`text-sm font-semibold ${danger ? "text-danger" : "text-soft"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function InviteSheet({ code, onClose }: { code: string; onClose: () => void }) {
  const t = shareMessages();
  return (
    <GlassSheet open onClose={onClose}>
      <Text className="font-display text-2xl text-fg">{t.code}</Text>
      <View className="items-center gap-3 py-5">
        <Text
          selectable
          className="font-display text-[40px] leading-[52px] tracking-widest text-couple"
        >
          {spaced(code)}
        </Text>
        <Text className="text-center text-base leading-6 text-soft">
          {t.codeBody}
        </Text>
      </View>
      <LiquidButton
        label={t.send}
        onPress={() =>
          void Share.share({
            message: fmt(t.message, { code: spaced(code) }),
          }).catch(() => undefined)
        }
      />
    </GlassSheet>
  );
}

/** Le code, puis le prénom de qui invite : on sait avec qui on partage avant de dire oui. */
function JoinSheet({ onClose }: { onClose: () => void }) {
  const t = shareMessages();
  const [code, setCode] = useState("");
  const peek = useMutation({
    mutationFn: () =>
      rpc<{ ok: true; name: string | null } | { ok: false }>(
        "couple",
        "peekInviteAction",
        code,
      ),
  });
  const join = useShareMutation(() => rpcOk("couple", "joinAction", code));
  const found = peek.data?.ok ? peek.data : null;
  const ready = code.replace(/[^a-z0-9]/gi, "").length === 8;
  return (
    <GlassSheet open onClose={onClose}>
      {found ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ gap: 12 }}>
          <Text className="font-display text-2xl text-fg">
            {found.name
              ? fmt(t.joinTitle, { name: found.name })
              : t.joinSomeone}
          </Text>
          <Text className="text-base leading-6 text-soft">{t.joinBody}</Text>
          <Text className="text-sm text-muted">{t.private}</Text>
        </Animated.View>
      ) : (
        <>
          <Text className="font-display text-2xl text-fg">{t.enter}</Text>
          <BareInput
            autoFocus
            accessibilityLabel={t.enter}
            placeholder="ABCD 2345"
            value={code}
            maxLength={12}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            onChangeText={(text) => {
              setCode(text);
              peek.reset();
            }}
          />
        </>
      )}
      {join.isError || peek.isError || peek.data?.ok === false ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {peek.data?.ok === false ? t.unknown : t.error}
        </Text>
      ) : null}
      <LiquidButton
        label={found ? t.join : t.check}
        disabled={!ready}
        loading={peek.isPending || join.isPending}
        onPress={() =>
          found ? join.mutate(undefined, { onSuccess: onClose }) : peek.mutate()
        }
      />
    </GlassSheet>
  );
}

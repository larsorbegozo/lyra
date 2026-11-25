import { router } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { erasePhoneProgress, forgetAccountSync } from "@/data/erase-progress";
import type { SqlDatabase } from "@/data/sql-database";
import { useDatabase } from "@/features/startup/database-provider";
import { Button } from "@/ui/button";
import { CodeField } from "@/ui/code-field";
import { FilterChips } from "@/ui/filter-chips";
import { ScreenHeader } from "@/ui/screen-header";
import { screenGutter, space, useTheme } from "@/ui/theme";
import { ThemedText } from "@/ui/themed-text";

import {
  CODE_LENGTH,
  deleteAccountOnServer,
  sendDeletionCode,
  signOut,
  verifyCode,
} from "./auth-api";
import type { AuthFailure, DeleteAccountClient } from "./auth-api";
import { useAuthSession } from "./use-auth-session";
import { useSupabaseClient } from "./use-supabase-client";

/** What happens to the answers and cards on this phone when the account is deleted. */
type PhoneChoice = "keep" | "erase";

type Step = "choose" | "code" | "done";

const FAILURE_KEYS = {
  "invalid-email": "account.errors.unknown",
  "wrong-code": "account.errors.wrongCode",
  "rate-limited": "account.errors.rateLimited",
  network: "account.errors.network",
  server: "account.errors.server",
  unknown: "account.errors.unknown",
} as const satisfies Record<AuthFailure, string>;

/**
 * The deletion flow for a given client and database. Separate from the screen so tests can pass fakes. It never deletes
 * anything before the learner has typed a fresh emailed code: the server asks for one too, so a phone left unlocked is not
 * enough to delete an account.
 */
export function DeleteAccountView({
  client,
  db,
  onFinished,
}: {
  client: DeleteAccountClient;
  db: SqlDatabase;
  onFinished: () => void;
}) {
  const { t } = useTranslation();
  const session = useAuthSession(client.auth);
  const [step, setStep] = useState<Step>("choose");
  const [phoneChoice, setPhoneChoice] = useState<PhoneChoice>("keep");
  const [code, setCode] = useState("");
  const [failure, setFailure] = useState<AuthFailure | "short-code" | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  // Once the server has deleted the account there is nothing to confirm again: a retry only finishes this phone.
  const serverDone = useRef(false);

  /** Runs one request: ignores a second tap while it is out, and keeps the failure to show under the field. */
  async function run(
    request: () => Promise<AuthFailure | null>,
    onDone: () => void,
  ) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    const result = await request();
    setBusy(false);
    if (result === null) onDone();
    else setFailure(result);
  }

  async function deleteEverything(
    email: string,
    digits: string,
  ): Promise<AuthFailure | null> {
    if (!serverDone.current) {
      const checked = await verifyCode(client.auth, email, digits);
      if (checked !== null) {
        setCode("");
        return checked;
      }
      const deleted = await deleteAccountOnServer(client);
      if (deleted !== null) return deleted;
      serverDone.current = true;
    }
    try {
      await (phoneChoice === "erase"
        ? erasePhoneProgress(db)
        : forgetAccountSync(db));
    } catch (error) {
      console.error(
        "This phone could not be cleaned after deleting the account.",
        error,
      );
      return "unknown";
    }
    await signOut(client.auth);
    return null;
  }

  if (step === "done") {
    return (
      <View style={styles.section}>
        <ThemedText variant="title" accessibilityRole="header">
          {t("deleteAccount.doneTitle")}
        </ThemedText>
        <ThemedText variant="body" accessibilityLiveRegion="polite">
          {t(
            phoneChoice === "erase"
              ? "deleteAccount.doneErase"
              : "deleteAccount.doneKeep",
          )}
        </ThemedText>
        <Button
          variant="primary"
          label={t("deleteAccount.done")}
          onPress={onFinished}
        />
      </View>
    );
  }

  if (session.status === "loading") {
    return (
      <ThemedText variant="body" color="textMuted">
        {t("deleteAccount.loading")}
      </ThemedText>
    );
  }
  if (session.status === "signedOut") {
    return (
      <View style={styles.section}>
        <ThemedText variant="body">{t("deleteAccount.signedOut")}</ThemedText>
        <Button
          variant="secondary"
          label={t("deleteAccount.done")}
          onPress={onFinished}
        />
      </View>
    );
  }

  const { email } = session;
  const error =
    failure === null
      ? undefined
      : t(
          failure === "short-code"
            ? "account.errors.shortCode"
            : FAILURE_KEYS[failure],
          { length: CODE_LENGTH },
        );

  if (step === "choose") {
    return (
      <View style={styles.section}>
        <ThemedText variant="body">{t("deleteAccount.warning")}</ThemedText>
        <ThemedText variant="title" accessibilityRole="header">
          {t("deleteAccount.phoneQuestion")}
        </ThemedText>
        <FilterChips
          accessibilityLabel={t("deleteAccount.phoneChoice")}
          value={phoneChoice}
          onChange={setPhoneChoice}
          options={[
            { value: "keep", label: t("deleteAccount.keep") },
            { value: "erase", label: t("deleteAccount.erase") },
          ]}
        />
        <ThemedText variant="body" color="textMuted">
          {t(
            phoneChoice === "erase"
              ? "deleteAccount.eraseNote"
              : "deleteAccount.keepNote",
          )}
        </ThemedText>
        {error !== undefined && (
          <ThemedText
            variant="caption"
            color="wrong"
            accessibilityLiveRegion="polite"
          >
            {error}
          </ThemedText>
        )}
        <Button
          variant="primary"
          label={
            busy ? t("deleteAccount.sending") : t("deleteAccount.sendCode")
          }
          onPress={() =>
            void run(
              () => sendDeletionCode(client.auth, email),
              () => setStep("code"),
            )
          }
        />
        <Button
          variant="ghost"
          label={t("deleteAccount.cancel")}
          onPress={onFinished}
        />
      </View>
    );
  }

  // The last digit does not send the code here: deleting an account waits for an explicit tap.
  const confirm = () => {
    if (!serverDone.current && code.length < CODE_LENGTH)
      setFailure("short-code");
    else
      void run(
        () => deleteEverything(email, code),
        () => setStep("done"),
      );
  };
  return (
    <View style={styles.section}>
      <ThemedText variant="title" accessibilityRole="header">
        {t("deleteAccount.codeTitle")}
      </ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t("deleteAccount.codeIntro", { email, length: CODE_LENGTH })}
      </ThemedText>
      <CodeField
        label={t("deleteAccount.codeLabel")}
        value={code}
        onChangeText={(digits) => {
          setCode(digits);
          setFailure(null);
        }}
        length={CODE_LENGTH}
        error={error}
        autoFocus
      />
      <Button
        variant="primary"
        label={busy ? t("deleteAccount.deleting") : t("deleteAccount.confirm")}
        onPress={confirm}
      />
      <Button
        variant="ghost"
        label={t("deleteAccount.cancel")}
        onPress={onFinished}
      />
    </View>
  );
}

/** Delete account (design/DESIGN.md §14), reached from Cuenta while signed in. */
export function DeleteAccountScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const client = useSupabaseClient();
  const { db } = useDatabase();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top, paddingBottom: insets.bottom + space.s6 },
        ]}
      >
        <ScreenHeader
          title={t("deleteAccount.title")}
          closeLabel={t("deleteAccount.close")}
          onClose={() => router.back()}
        />
        <View style={styles.body}>
          {client === null ? (
            <ThemedText variant="body" color="textMuted">
              {t("account.unavailable")}
            </ThemedText>
          ) : (
            <DeleteAccountView
              client={client}
              db={db}
              onFinished={() => router.back()}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6 },
  body: { paddingHorizontal: screenGutter },
  section: { gap: space.s4 },
});

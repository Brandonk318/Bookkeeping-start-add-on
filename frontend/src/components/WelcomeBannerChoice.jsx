import { useEffect, useState } from "react";
import { PartyPopper } from "lucide-react";
import { toast } from "sonner";
import client, { api, errMsg } from "@/lib/api";
import { welcomeT } from "@/lib/welcomeI18n";
import { Card } from "@/components/Page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Onboarding's FIRST question: how (or whether) the welcome banner may
 * celebrate this member. Until it is answered, the choice is "undecided"
 * and NOTHING is announced — privacy by default.
 *
 * - named:     the banner shows the member's chosen, sanitized display name
 * - anonymous: the banner says only that "a new customer" joined
 * - opt_out:   no announcement at all; choosing it later removes an existing
 *              announcement immediately (backend PUT /welcome/consent)
 *
 * The same form is reused in Settings so members can change their mind.
 */
export function WelcomeBannerChoiceForm({ initialChoice, initialName, onSaved }) {
  const [choice, setChoice] = useState(initialChoice || "anonymous");
  const [name, setName] = useState(initialName || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialChoice && initialChoice !== "undecided") setChoice(initialChoice);
    if (initialName) setName(initialName);
  }, [initialChoice, initialName]);

  const save = async () => {
    setBusy(true);
    try {
      const res = await api_putConsent(choice, name);
      toast.success(welcomeT("consentSaved"));
      onSaved?.(res);
    } catch (e) {
      toast.error(errMsg(e) || welcomeT("consentError"));
    } finally {
      setBusy(false);
    }
  };

  const opts = [
    { value: "named", label: welcomeT("choiceNamed"), testid: "welcome-choice-named" },
    { value: "anonymous", label: welcomeT("choiceAnonymous"), testid: "welcome-choice-anonymous" },
    { value: "opt_out", label: welcomeT("choiceOptOut"), testid: "welcome-choice-optout" },
  ];

  return (
    <div>
      <div className="space-y-2" role="radiogroup" aria-label={welcomeT("consentTitle")}>
        {opts.map((o) => (
          <label
            key={o.value}
            className={`flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer text-sm ${
              choice === o.value
                ? "border-amber-500/50 bg-amber-500/5 text-gray-100"
                : "border-[#222838] text-gray-300 hover:bg-[#161b25]"
            }`}
          >
            <input
              type="radio"
              name="welcome-banner-choice"
              value={o.value}
              data-testid={o.testid}
              checked={choice === o.value}
              onChange={() => setChoice(o.value)}
              className="mt-0.5 accent-amber-500"
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {choice === "named" && (
        <Input
          data-testid="welcome-display-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={welcomeT("displayNamePlaceholder")}
          maxLength={24}
          className="mt-3 bg-[#0F1218] border-[#222838]"
          aria-label={welcomeT("displayNamePlaceholder")}
        />
      )}
      <Button
        data-testid="welcome-consent-save"
        onClick={save}
        disabled={busy || (choice === "named" && !name.trim())}
        className="mt-4 bg-amber-600 hover:bg-amber-500 text-black font-semibold"
      >
        {welcomeT("consentSave")}
      </Button>
    </div>
  );
}

function api_putConsent(choice, name) {
  // api.js's helper wraps get/post/patch/del only; use its axios client
  // (the default export) for this PUT.
  return client
    .put("/welcome/consent", { choice, display_name: choice === "named" ? name : null })
    .then((r) => r.data);
}

/** Settings section: change the choice later — a later opt-out removes the
 *  announcement immediately (handled server-side in apply_choice). */
export function WelcomeBannerSettingsCard() {
  const [state, setState] = useState(null);
  useEffect(() => {
    api.get("/welcome/consent").then(setState).catch(() => setState({ choice: "undecided" }));
  }, []);
  if (!state) return null;
  return (
    <Card data-testid="welcome-banner-settings">
      <h3 className="font-semibold text-gray-100 mb-1 flex items-center gap-2">
        <PartyPopper className="w-4 h-4 text-amber-400" /> Welcome banner
      </h3>
      <p className="text-sm text-gray-500 mb-4">{welcomeT("consentBody")}</p>
      <WelcomeBannerChoiceForm
        initialChoice={state.choice}
        initialName={state.display_name || ""}
        onSaved={setState}
      />
    </Card>
  );
}

/** The onboarding prompt: renders only while the member hasn't chosen. */
export default function WelcomeConsentPrompt() {
  const [state, setState] = useState(null);

  useEffect(() => {
    api
      .get("/welcome/consent")
      .then(setState)
      .catch(() => setState({ choice: "chosen-elsewhere" }));
  }, []);

  if (!state || state.choice !== "undecided") return null;

  return (
    <Card className="p-5 mb-4 border-amber-500/30" data-testid="welcome-consent-prompt">
      <div className="mb-2 flex items-center gap-2 font-medium text-gray-100">
        <PartyPopper size={16} className="text-amber-400" />
        {welcomeT("consentTitle")}
      </div>
      <p className="text-sm text-gray-400 mb-4 leading-relaxed">{welcomeT("consentBody")}</p>
      <WelcomeBannerChoiceForm onSaved={() => setState({ choice: "done" })} />
    </Card>
  );
}

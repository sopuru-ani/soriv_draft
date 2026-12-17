import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { RotateCcw, Undo2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CRISIS_MESSAGE, getCrisisMessageLines } from "./crisis";
import { MAX_TEXT_INPUT_LENGTH } from "./match";
import { useChatFlow } from "./useChatFlow";

const DISCLAIMER =
  "I'm an automated assistant, not a counselor or medical professional. I share general information and resources.";

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Stage1ChatProps = {
  onClose: () => void;
};

function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, index) =>
    part.startsWith("http") ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2"
      >
        {part}
      </a>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

export default function Stage1Chat({ onClose }: Stage1ChatProps) {
  const {
    history,
    options,
    select,
    submitText,
    back,
    restart,
    currentNodeId,
    inCrisis,
    awaitingLocation,
    textInputEnabled,
  } = useChatFlow();

  const [showCrisisHelp, setShowCrisisHelp] = useState(false);
  const [locationDraft, setLocationDraft] = useState("");
  const [textDraft, setTextDraft] = useState("");

  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevHistoryLen = useRef(0);

  const titleId = useId();
  const liveId = useId();
  const crisisLines = getCrisisMessageLines();
  const canGoBack = currentNodeId !== "root" || inCrisis;
  const showGeneralTextInput =
    textInputEnabled && !awaitingLocation && !inCrisis && !showCrisisHelp;

  useEffect(() => {
    if (prevHistoryLen.current === 0) {
      prevHistoryLen.current = history.length;
      return;
    }
    if (history.length !== prevHistoryLen.current || showCrisisHelp) {
      messagesEndRef.current?.scrollIntoView({ block: "nearest" });
    }
    prevHistoryLen.current = history.length;
  }, [history, showCrisisHelp]);

  useEffect(() => {
    if (!awaitingLocation) return;
    const focusInput = window.setTimeout(() => {
      locationInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(focusInput);
  }, [awaitingLocation, history.length]);

  useEffect(() => {
    const focusClose = window.setTimeout(() => {
      if (awaitingLocation) {
        locationInputRef.current?.focus();
      } else {
        closeRef.current?.focus();
      }
    }, 20);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      const focusables = panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (focusables.length === 0) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusClose);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, awaitingLocation]);

  const handleLocationSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = locationDraft.trim();
    if (!value) return;
    submitText(value);
    setLocationDraft("");
  };

  const handleTextSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = textDraft.trim();
    if (!value) return;
    submitText(value);
    setTextDraft("");
  };

  return (
    <div
      ref={panelRef}
      id="soriv-chat-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="pointer-events-auto absolute inset-x-4 top-28 bottom-32 flex flex-col overflow-hidden rounded-3xl bg-background shadow-xl ring-1 ring-border md:inset-x-auto md:top-auto md:right-10 md:bottom-32 md:h-[min(36rem,calc(100dvh-11rem))] md:w-96"
    >
      <header className="flex shrink-0 items-center gap-3 border-t-2 border-t-accent border-b border-b-border px-4 py-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary">
          <span
            aria-hidden
            className="size-5 bg-primary-foreground [mask:url('/chat-smile-ai.svg')_center_/_contain_no-repeat] [-webkit-mask:url('/chat-smile-ai.svg')_center_/_contain_no-repeat]"
          />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-sm font-semibold text-foreground">
            SOR IV
          </h2>
          <p className="text-xs text-muted-foreground">
            Information and referrals only
          </p>
          <button
            type="button"
            className="mt-1 text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setShowCrisisHelp(true)}
          >
            Need help now?
          </button>
        </div>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close chat"
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onClose}
        >
          <X aria-hidden className="size-4" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div
          id={liveId}
          aria-live="polite"
          aria-relevant="additions"
          className="space-y-3"
        >
          <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            {DISCLAIMER}
          </div>

          {history.map((message) => (
            <div
              key={message.id}
              className={cn(
                "max-w-[92%] rounded-2xl px-3 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                message.role === "user"
                  ? "ml-auto rounded-br-md bg-primary text-primary-foreground"
                  : "rounded-bl-md bg-muted text-foreground",
                message.isCrisis && "border border-destructive/30 bg-destructive/5",
              )}
            >
              {linkify(message.text)}
            </div>
          ))}

          {showCrisisHelp ? (
            <div
              className="rounded-2xl border border-destructive/30 bg-destructive/5 px-3 py-3 text-sm"
              role="region"
              aria-label="Crisis resources"
            >
              <p className="font-semibold text-foreground">
                {CRISIS_MESSAGE.headline}
              </p>
              <p className="mt-2 text-muted-foreground">{CRISIS_MESSAGE.body}</p>
              <ul className="mt-3 space-y-2">
                {crisisLines.map((line) => (
                  <li key={line.id}>
                    <a
                      href={line.href}
                      className="font-semibold text-primary underline underline-offset-2 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {line.label}
                    </a>
                    <span className="text-muted-foreground"> — {line.detail}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="mt-3 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => setShowCrisisHelp(false)}
              >
                Back to chat
              </button>
            </div>
          ) : null}

          {!showCrisisHelp && options.length > 0 ? (
            <div
              className="flex flex-col gap-2 pt-1"
              role="group"
              aria-label="Suggested replies"
            >
              {options.map((option) => (
                <button
                  key={`${currentNodeId}-${option.next}`}
                  type="button"
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-left text-sm leading-snug text-foreground transition hover:border-primary/30 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => select(option.next)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {!showCrisisHelp ? (
        <div className="flex shrink-0 flex-col gap-2 border-t border-border px-4 py-3">
          {awaitingLocation ? (
            <form
              className="flex gap-2"
              onSubmit={handleLocationSubmit}
              aria-label="County or ZIP lookup"
            >
              <label className="sr-only" htmlFor="soriv-location-input">
                County or 5-digit ZIP code
              </label>
              <Input
                ref={locationInputRef}
                id="soriv-location-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                enterKeyHint="search"
                maxLength={60}
                placeholder="County or ZIP"
                value={locationDraft}
                onChange={(event) => setLocationDraft(event.target.value)}
              />
              <button
                type="submit"
                className="shrink-0 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                disabled={!locationDraft.trim()}
              >
                Look up
              </button>
            </form>
          ) : null}

          {showGeneralTextInput ? (
            <form
              className="flex gap-2"
              onSubmit={handleTextSubmit}
              aria-label="Ask about a topic"
            >
              <label className="sr-only" htmlFor="soriv-text-input">
                Type a short question
              </label>
              <Input
                id="soriv-text-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                enterKeyHint="send"
                maxLength={MAX_TEXT_INPUT_LENGTH}
                placeholder="Type a short question"
                value={textDraft}
                onChange={(event) => setTextDraft(event.target.value)}
              />
              <button
                type="submit"
                className="shrink-0 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                disabled={!textDraft.trim()}
              >
                Send
              </button>
            </form>
          ) : null}

          <div className="flex items-center gap-1">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              disabled={!canGoBack}
              onClick={() => back()}
            >
              <Undo2 aria-hidden className="size-3.5" />
              Back
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => {
                setShowCrisisHelp(false);
                setLocationDraft("");
                setTextDraft("");
                restart();
              }}
            >
              <RotateCcw aria-hidden className="size-3.5" />
              Restart
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            This chat does not save your conversation.
          </p>
        </div>
      ) : null}
    </div>
  );
}

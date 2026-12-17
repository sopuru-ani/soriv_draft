import { useCallback, useRef, useState } from "react";
import { X } from "lucide-react";
import Stage1Chat from "@/stage1-chatbot";

function Chatbox() {
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => launcherRef.current?.focus(), 0);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {open ? <Stage1Chat onClose={close} /> : null}
      <button
        ref={launcherRef}
        type="button"
        aria-label={open ? "Close chat" : "Open chat"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? "soriv-chat-panel" : undefined}
        tabIndex={open ? -1 : 0}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
        className="group pointer-events-auto absolute right-10 bottom-10 flex size-16 cursor-pointer items-center justify-center rounded-full bg-white shadow-md ring-1 ring-border transition hover:shadow-lg"
      >
        {open ? (
          <X aria-hidden className="size-7 text-primary" />
        ) : (
          <span
            aria-hidden
            className="size-9 bg-primary transition group-hover:bg-secondary [mask:url('/chat-smile-ai.svg')_center_/_contain_no-repeat] [-webkit-mask:url('/chat-smile-ai.svg')_center_/_contain_no-repeat]"
          />
        )}
      </button>
    </div>
  );
}

export default Chatbox;

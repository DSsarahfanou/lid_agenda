"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui";

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
};

type ConfirmState = ConfirmOptions & { open: boolean };

type ConfirmApi = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmApi | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmState | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const confirmButton = useRef<HTMLButtonElement | null>(null);

  const close = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setState(null);
  }, []);

  const confirm = useCallback<ConfirmApi>((options) => {
    resolver.current?.(false);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setState({ ...options, open: true });
    });
  }, []);

  useEffect(() => {
    if (!state?.open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => confirmButton.current?.focus(), 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      clearTimeout(timer);
    };
  }, [state?.open, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state?.open ? (
        <div className="lid-no-print fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-lid-ink/40 backdrop-blur-[2px]"
            onClick={() => close(false)}
            aria-hidden="true"
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="lid-confirm-title"
            aria-describedby={state.message ? "lid-confirm-message" : undefined}
            className="lid-scale relative w-full max-w-sm rounded-2xl border border-black/10 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${
                  state.tone === "danger"
                    ? "bg-lid-red/10 text-lid-red"
                    : "bg-lid-blue-soft text-lid-blue"
                }`}
                aria-hidden="true"
              >
                {state.tone === "danger" ? "!" : "?"}
              </span>
              <div className="min-w-0">
                <h2
                  id="lid-confirm-title"
                  className="text-lg font-semibold leading-tight"
                >
                  {state.title}
                </h2>
                {state.message ? (
                  <p
                    id="lid-confirm-message"
                    className="mt-1 text-sm leading-relaxed text-lid-muted"
                  >
                    {state.message}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => close(false)}>
                {state.cancelLabel ?? "Annuler"}
              </Button>
              <Button
                ref={confirmButton}
                variant={state.tone === "danger" ? "danger" : "primary"}
                size="sm"
                onClick={() => close(true)}
              >
                {state.confirmLabel ?? "Confirmer"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmApi {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error("useConfirm doit être utilisé dans ConfirmProvider.");
  }
  return context;
}

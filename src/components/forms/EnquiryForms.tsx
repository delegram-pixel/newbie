"use client";

import { useEffect } from "react";

function labelFor(name: string) {
  if (name.startsWith("_")) return name;
  return name.replaceAll("_", " ").replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (character) => character.toUpperCase());
}

function updateValidation(event: Event) {
  const control = event.target;
  if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return;
  if (!control.form?.matches("[data-np-form]") || !control.id) return;
  if (event.type !== "invalid" && !control.hasAttribute("aria-invalid")) return;

  const feedback = document.getElementById(`${control.id}-error`);
  if (!feedback) return;

  const message = control.validationMessage;
  feedback.textContent = message;
  feedback.hidden = !message;
  if (message) control.setAttribute("aria-invalid", "true");
  else control.removeAttribute("aria-invalid");
}

export function EnquiryForms() {
  useEffect(() => {
    async function onSubmit(event: Event) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.matches("[data-np-form]")) return;
      event.preventDefault();

      const status = form.querySelector<HTMLElement>(".np-form__status");
      const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
      const endpoint = form.dataset.endpoint?.trim();
      const email = form.dataset.email?.trim();
      const original = button?.textContent ?? "Send";

      const show = (message: string, state: "success" | "error" | "notice" = "notice") => {
        if (!status) return;
        status.dataset.state = state;
        status.textContent = message;
      };

      if (status) {
        delete status.dataset.state;
        status.textContent = "";
      }
      if (button) {
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
        button.textContent = "Sending…";
      }

      try {
        const data = new FormData(form);

        // Quietly accept submissions that fill the honeypot.
        if (String(data.get("_gotcha") ?? "").trim()) {
          form.reset();
          show("Thanks — your message has been sent.", "success");
          return;
        }

        if (endpoint) {
          const response = await fetch(endpoint, {
            method: "POST",
            body: data,
            headers: { Accept: "application/json" },
          });
          if (!response.ok) throw new Error("Request failed with " + response.status);
          form.reset();
          show("Thanks — your message has been sent. We will be in touch.", "success");
          return;
        }

        if (email) {
          const details = [...data.entries()]
            .filter(([key, value]) => typeof value === "string" && value.trim() && !key.startsWith("_"))
            .map(([key, value]) => `${labelFor(key)}: ${String(value)}`)
            .join("\n\n");
          const subject = String(data.get("_subject") ?? "Website enquiry");
          window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(details)}`;
          show("Opening your email app so you can finish sending.");
          return;
        }

        const fallback = email ?? "enquiries@thenewbieparent.com";
        show(`Online forms are not connected yet. Please email ${fallback} and we will pick it up there.`, "notice");
      } catch {
        show("Sorry, something went wrong. Please email enquiries@thenewbieparent.com instead.", "error");
      } finally {
        if (button) {
          button.disabled = false;
          button.removeAttribute("aria-busy");
          button.textContent = original;
        }
      }
    }

    document.addEventListener("submit", onSubmit);
    document.addEventListener("invalid", updateValidation, true);
    document.addEventListener("input", updateValidation);
    return () => {
      document.removeEventListener("submit", onSubmit);
      document.removeEventListener("invalid", updateValidation, true);
      document.removeEventListener("input", updateValidation);
    };
  }, []);

  return null;
}

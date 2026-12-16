"use client";

import { useEffect, useRef, useState } from "react";

type ProfileDialogData = {
  name: string;
  role: string;
  group: string;
  mediaHtml: string;
  bodyHtml: string;
};

type LockableLenis = {
  isStopped?: boolean;
  stop?: () => void;
  start?: () => void;
  internalStop?: () => void;
  internalStart?: () => void;
};

function lockBackgroundScroll() {
  // Freeze the page in place and stop Lenis so wheel/touch input outside the
  // profile panel cannot move the document behind the dialog.
  const root = document.documentElement;
  const body = document.body;
  const scrollY = window.scrollY;
  const scrollbarWidth = window.innerWidth - root.clientWidth;
  const previous = {
    rootOverflow: root.style.overflow,
    bodyPosition: body.style.position,
    bodyTop: body.style.top,
    bodyLeft: body.style.left,
    bodyRight: body.style.right,
    bodyWidth: body.style.width,
    bodyOverflow: body.style.overflow,
  };

  const lenis = window.lenis as unknown as LockableLenis | undefined;
  let stoppedLenis = false;
  if (lenis && !lenis.isStopped) {
    stoppedLenis = true;
    if (typeof lenis.internalStop === "function") lenis.internalStop();
    else lenis.stop?.();
  }

  root.style.overflow = "hidden";
  body.style.position = "fixed";
  body.style.top = `-${scrollY}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = scrollbarWidth > 0 ? `calc(100% - ${scrollbarWidth}px)` : "100%";
  body.style.overflow = "hidden";

  let released = false;
  return () => {
    if (released) return;
    released = true;

    root.style.overflow = previous.rootOverflow;
    body.style.position = previous.bodyPosition;
    body.style.top = previous.bodyTop;
    body.style.left = previous.bodyLeft;
    body.style.right = previous.bodyRight;
    body.style.width = previous.bodyWidth;
    body.style.overflow = previous.bodyOverflow;

    window.scrollTo(0, scrollY);

    if (lenis && stoppedLenis) {
      if (typeof lenis.internalStart === "function") lenis.internalStart();
      else lenis.start?.();
    }
  };
}

export function TeamProfiles() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [profile, setProfile] = useState<ProfileDialogData | null>(null);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const trigger = target.closest<HTMLElement>("[data-profile-open]");
      if (!trigger) return;

      const card = trigger.closest<HTMLElement>(".np-person");
      if (!card) return;

      const template = card.querySelector<HTMLTemplateElement>("template[data-profile-content]");
      const media = card.querySelector<HTMLElement>(".np-person__media");
      const name = card.querySelector<HTMLElement>(".np-person__name")?.textContent?.trim() ?? "";
      const role = card.querySelector<HTMLElement>(".np-person__role")?.textContent?.trim() ?? "";

      let bodyHtml = "";
      if (template) {
        const wrapper = document.createElement("div");
        wrapper.append(template.content.cloneNode(true));
        bodyHtml = wrapper.innerHTML;
      }

      setProfile({
        name,
        role,
        group: card.dataset.group === "board" ? "Board of directors" : "Volunteer leadership and advisory team",
        mediaHtml: media?.innerHTML ?? "",
        bodyHtml,
      });
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function onClose() {
      setProfile(null);
    }

    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !profile) return;

    if (!dialog.open) dialog.showModal();

    const panel = dialog.querySelector<HTMLElement>(".np-profile-dialog__panel");
    if (panel) panel.scrollTop = 0;

    return lockBackgroundScroll();
  }, [profile]);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      className="np-profile-dialog"
      aria-labelledby="np-profile-dialog-title"
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
    >
      {profile ? (
        <div className="np-profile-dialog__panel" data-lenis-prevent>
          <button type="button" className="np-profile-dialog__close" onClick={close}>
            <span className="np-profile-dialog__sr">Close profile</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <header className="np-profile-dialog__header">
            <div className="np-profile-dialog__media" dangerouslySetInnerHTML={{ __html: profile.mediaHtml }} />
            <div className="np-profile-dialog__identity">
              <p className="np-profile-dialog__eyebrow">{profile.group}</p>
              <h2 id="np-profile-dialog-title" className="np-profile-dialog__name">
                {profile.name}
              </h2>
              <p className="np-profile-dialog__role">{profile.role}</p>
            </div>
          </header>
          <div className="np-profile-dialog__content" dangerouslySetInnerHTML={{ __html: profile.bodyHtml }} />
        </div>
      ) : null}
    </dialog>
  );
}

import { escapeHtml } from "./html";
import { siteConfig } from "./newbie-site";

type FieldBase = {
  name: string;
  label: string;
  required?: boolean;
  help?: string;
  wide?: boolean;
};

export type FormField =
  | (FieldBase & { kind: "text" | "email" | "tel"; autocomplete?: string; placeholder?: string })
  | (FieldBase & { kind: "textarea"; rows?: number; placeholder?: string })
  | (FieldBase & { kind: "select"; options: readonly string[]; placeholder?: string })
  | (FieldBase & { kind: "checkboxes"; options: readonly string[]; legend?: string })
  | (FieldBase & { kind: "consent"; label: string });

function fieldName(formId: string, name: string) {
  return `${formId}-${name}`;
}

function describedBy(id: string, help?: string) {
  return ` aria-describedby="${help ? `${id}-help ` : ""}${id}-error"`;
}

function helpText(id: string, help?: string) {
  return help ? `<p class="np-field__help" id="${id}-help">${escapeHtml(help)}</p>` : "";
}

function fieldFeedback(id: string, help?: string) {
  return `${helpText(id, help)}<p class="np-field__error" id="${id}-error" hidden></p>`;
}

function renderField(formId: string, field: FormField) {
  const id = fieldName(formId, field.name);
  const required = field.required ? " required" : "";
  const requiredMark = field.required ? '<span class="np-field__required" aria-hidden="true">*</span>' : "";
  const wide = field.wide || field.kind === "textarea" || field.kind === "checkboxes" || field.kind === "consent";

  if (field.kind === "checkboxes") {
    return `<fieldset class="np-field${wide ? " np-field--wide" : ""}">
      <legend>${escapeHtml(field.legend ?? field.label)}${requiredMark}</legend>
      ${helpText(id, field.help)}
      <div class="np-options">
        ${field.options.map((option, index) => `<label class="np-check" for="${id}-${index}">
          <input id="${id}-${index}" type="checkbox" name="${escapeHtml(field.name)}" value="${escapeHtml(option)}">
          <span>${escapeHtml(option)}</span>
        </label>`).join("")}
      </div>
    </fieldset>`;
  }

  if (field.kind === "consent") {
    return `<div class="np-field np-field--wide">
      <label class="np-check" for="${id}">
        <input id="${id}" type="checkbox" name="${escapeHtml(field.name)}" value="yes"${required}${describedBy(id, field.help)}>
        <span>${escapeHtml(field.label)}</span>
      </label>
      ${fieldFeedback(id, field.help)}
    </div>`;
  }

  if (field.kind === "select") {
    return `<div class="np-field${wide ? " np-field--wide" : ""}">
      <label for="${id}">${escapeHtml(field.label)}${requiredMark}</label>
      <select id="${id}" name="${escapeHtml(field.name)}"${required}${describedBy(id, field.help)}>
        <option value="">${escapeHtml(field.placeholder ?? "Please choose")}</option>
        ${field.options.map(option => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join("")}
      </select>
      ${fieldFeedback(id, field.help)}
    </div>`;
  }

  if (field.kind === "textarea") {
    return `<div class="np-field np-field--wide">
      <label for="${id}">${escapeHtml(field.label)}${requiredMark}</label>
      <textarea id="${id}" name="${escapeHtml(field.name)}" rows="${field.rows ?? 4}"${required}${describedBy(id, field.help)} placeholder="${escapeHtml(field.placeholder ?? "")}"></textarea>
      ${fieldFeedback(id, field.help)}
    </div>`;
  }

  return `<div class="np-field${wide ? " np-field--wide" : ""}">
    <label for="${id}">${escapeHtml(field.label)}${requiredMark}</label>
    <input id="${id}" type="${field.kind}" name="${escapeHtml(field.name)}"${required}${describedBy(id, field.help)}
      ${field.kind === "email" ? 'spellcheck="false"' : ""}
      ${field.autocomplete ? `autocomplete="${escapeHtml(field.autocomplete)}"` : ""}
      placeholder="${escapeHtml(field.placeholder ?? "")}">
    ${fieldFeedback(id, field.help)}
  </div>`;
}

export function enquiryForm({
  id,
  fields,
  submitLabel,
  subject,
  note,
}: {
  id: string;
  fields: readonly FormField[];
  submitLabel: string;
  subject: string;
  note?: string;
}) {
  const action = siteConfig.formEndpoint ?? (siteConfig.contactEmail ? `mailto:${siteConfig.contactEmail}` : "#");
  return `<form class="np-form" id="${escapeHtml(id)}" data-np-form
      data-endpoint="${escapeHtml(siteConfig.formEndpoint ?? "")}"
      data-email="${escapeHtml(siteConfig.contactEmail ?? "")}"
      method="post" action="${escapeHtml(action)}">
    <input type="hidden" name="_subject" value="${escapeHtml(subject)}">
    <input type="text" name="_gotcha" class="np-honeypot" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="np-form__grid">
      ${fields.map(field => renderField(id, field)).join("")}
    </div>
    <div class="np-form__actions">
      <button class="np-button" type="submit">${escapeHtml(submitLabel)}</button>
      <p class="np-form__status" role="status" aria-atomic="true"></p>
    </div>
    <p class="np-form__fallback">${note ? `${escapeHtml(note)} ` : ""}You can also email
      <a href="mailto:${escapeHtml(siteConfig.contactEmail ?? "")}">${escapeHtml(siteConfig.contactEmail ?? "")}</a> or message us on
      <a href="${siteConfig.social.instagram}">Instagram</a>.</p>
  </form>`;
}

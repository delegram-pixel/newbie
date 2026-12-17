import { consentTerms, type Participant } from "@/lib/booking/model";

type Props = { value: Participant; onChange: (value: Participant) => void };

export function ParticipantFields({ value, onChange }: Props) {
  const update = (key: keyof Omit<Participant, "consents">, text: string) => onChange({ ...value, [key]: text });
  return <>
    <div className="book-fields">
      <label>Full name<input autoComplete="name" required maxLength={120} value={value.name} onChange={e => update("name", e.target.value)} /></label>
      <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={value.email} onChange={e => update("email", e.target.value)} /></label>
      <label>Phone number (optional)<input type="tel" autoComplete="tel" maxLength={40} value={value.phone} onChange={e => update("phone", e.target.value)} /></label>
      <label>Location (optional)<input autoComplete="address-level2" maxLength={150} value={value.location} onChange={e => update("location", e.target.value)} /></label>
    </div>
    <label>Interview topic<textarea required maxLength={1000} rows={3} value={value.topic} onChange={e => update("topic", e.target.value)} /></label>
    <details className="book-profile"><summary>Optional profile details</summary>
      <div className="book-fields">
        <label>Organisation or role<input autoComplete="organization" maxLength={150} value={value.organisation} onChange={e => update("organisation", e.target.value)} /></label>
        <label>Website or social profile<input type="url" maxLength={500} value={value.profileUrl} onChange={e => update("profileUrl", e.target.value)} /></label>
      </div>
      <label>Short biography<textarea rows={3} maxLength={1000} value={value.biography} onChange={e => update("biography", e.target.value)} /></label>
    </details>
    <fieldset className="book-consents">
      <legend>Participation and consent</legend>
      <a href="/privacy/" target="_blank" rel="noreferrer">Read the privacy notice (opens a new tab)</a>
      {consentTerms.map(term => <label key={term.kind}><input type="checkbox" required checked={value.consents[term.kind] === term.version}
        onChange={e => onChange({ ...value, consents: { ...value.consents, [term.kind]: e.target.checked ? term.version : "" } })} />
        <span>{term.wording}</span></label>)}
    </fieldset>
  </>;
}

import { consentTerms, type Participant } from "@/lib/booking/model";

type Props = { value: Participant; onChange: (value: Participant) => void };

export function ParticipantFields({ value, onChange }: Props) {
  const update = (key: keyof Omit<Participant, "consents">, text: string) => onChange({ ...value, [key]: text });
  return <div className="book-form-sections">
    <section className="book-form-section" aria-labelledby="details-about">
      <div className="book-form-section-head">
        <h3 id="details-about">About you</h3>
        <p>We use these details to organise your interview and contact you about this booking.</p>
      </div>
      <div className="book-fields">
        <div className="book-field">
          <label htmlFor="booking-name">Full name</label>
          <input id="booking-name" autoComplete="name" required maxLength={120} value={value.name} onChange={e => update("name", e.target.value)} />
        </div>
        <div className="book-field">
          <label htmlFor="booking-email">Email address</label>
          <input id="booking-email" type="email" autoComplete="email" required maxLength={254} aria-describedby="booking-email-hint"
            value={value.email} onChange={e => update("email", e.target.value)} />
          <p className="book-hint" id="booking-email-hint">We send your verification code and confirmation here.</p>
        </div>
        <div className="book-field">
          <label htmlFor="booking-phone">Phone number <span className="book-optional">Optional</span></label>
          <input id="booking-phone" type="tel" autoComplete="tel" maxLength={40} value={value.phone} onChange={e => update("phone", e.target.value)} />
        </div>
        <div className="book-field">
          <label htmlFor="booking-location">Location <span className="book-optional">Optional</span></label>
          <input id="booking-location" autoComplete="address-level2" maxLength={150} value={value.location} onChange={e => update("location", e.target.value)} />
        </div>
      </div>
    </section>

    <section className="book-form-section" aria-labelledby="details-interview">
      <div className="book-form-section-head">
        <h3 id="details-interview">Your interview</h3>
        <p>Give us a starting point for the six-minute conversation.</p>
      </div>
      <div className="book-field">
        <label htmlFor="booking-topic">Interview topic</label>
        <textarea id="booking-topic" required maxLength={1000} rows={3} aria-describedby="booking-topic-hint"
          value={value.topic} onChange={e => update("topic", e.target.value)} />
        <p className="book-hint" id="booking-topic-hint">A sentence or two about what you would like to talk about.</p>
      </div>
      <details className="book-profile">
        <summary>Add optional profile details</summary>
        <div className="book-profile-body">
          <div className="book-fields">
            <div className="book-field">
              <label htmlFor="booking-organisation">Organisation or role</label>
              <input id="booking-organisation" autoComplete="organization" maxLength={150} value={value.organisation} onChange={e => update("organisation", e.target.value)} />
            </div>
            <div className="book-field">
              <label htmlFor="booking-profile">Website or social profile</label>
              <input id="booking-profile" type="url" maxLength={500} value={value.profileUrl} onChange={e => update("profileUrl", e.target.value)} />
            </div>
          </div>
          <div className="book-field">
            <label htmlFor="booking-bio">Short biography</label>
            <textarea id="booking-bio" rows={3} maxLength={1000} value={value.biography} onChange={e => update("biography", e.target.value)} />
          </div>
        </div>
      </details>
    </section>

    <fieldset className="book-form-section book-consents">
      <legend>Participation and consent</legend>
      <p className="book-consents-lede">All three are required to confirm your booking. <a href="/privacy/" target="_blank" rel="noreferrer">Read the privacy notice (opens a new tab)</a></p>
      {consentTerms.map(term => <label key={term.kind} className="book-consent">
        <input type="checkbox" required checked={value.consents[term.kind] === term.version}
          onChange={e => onChange({ ...value, consents: { ...value.consents, [term.kind]: e.target.checked ? term.version : "" } })} />
        <span>{term.wording}</span>
      </label>)}
    </fieldset>
  </div>;
}

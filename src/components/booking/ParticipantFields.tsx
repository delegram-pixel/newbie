


"use client";

import { useState } from "react";
import { consentTerms, type Participant } from "@/lib/booking/model";
import { discussionTopicGroups, discussionTopics, otherTopicOption, participantTypes } from "@/lib/booking/options";
import { ukCounties } from "@/lib/booking/counties";

type Props = { value: Participant; onChange: (value: Participant) => void };

export function ParticipantFields({ value, onChange }: Props) {
  const [customTopic, setCustomTopic] = useState(() => value.topic !== "" && !discussionTopics.includes(value.topic));
  const update = (key: keyof Omit<Participant, "consents" | "organisation" | "biography">, text: string) =>
    onChange({ ...value, [key]: text });
  const updateProfile = (key: "organisation" | "biography", text: string) => onChange({ ...value, [key]: text });
  const typedTopic = value.topic !== "" && !discussionTopics.includes(value.topic);
  const topicSelectValue = customTopic || typedTopic ? otherTopicOption : discussionTopics.includes(value.topic) ? value.topic : "";
  return <div className="book-form-sections">
    <section className="book-form-section" aria-labelledby="details-about">
      <div className="book-form-section-head">
        <h3 id="details-about">About you</h3>
        <p>We use these details to organise your interview and contact you about this booking.</p>
      </div>
      <div className="book-fields">
        <div className="book-field">
          <label htmlFor="booking-first-name">First name</label>
          <input id="booking-first-name" autoComplete="given-name" required maxLength={60} value={value.firstName} onChange={e => update("firstName", e.target.value)} />
        </div>
        <div className="book-field">
          <label htmlFor="booking-last-name">Last name</label>
          <input id="booking-last-name" autoComplete="family-name" required maxLength={60} value={value.lastName} onChange={e => update("lastName", e.target.value)} />
        </div>
        <div className="book-field">
          <label htmlFor="booking-email">Email address</label>
          <input id="booking-email" type="email" autoComplete="email" required maxLength={254} aria-describedby="booking-email-hint"
            value={value.email} onChange={e => update("email", e.target.value)} />
          <p className="book-hint" id="booking-email-hint">We send your verification code and confirmation here.</p>
        </div>
        <div className="book-field">
          <label htmlFor="booking-phone">Phone number</label>
          <input id="booking-phone" type="tel" autoComplete="tel" required maxLength={40} placeholder="+44 7700 900123"
            aria-describedby="booking-phone-hint" value={value.phone} onChange={e => update("phone", e.target.value)} />
          <p className="book-hint" id="booking-phone-hint">UK numbers only. Include the +44 country code, for example +44 7700 900123.</p>
        </div>
        <div className="book-field">
          <label htmlFor="booking-county">County</label>
          <select id="booking-county" autoComplete="address-level1" required aria-describedby="booking-county-hint"
            value={value.country} onChange={e => update("country", e.target.value)}>
            <option value="" disabled>Select your county</option>
            {ukCounties.map(group => <optgroup key={group.nation} label={group.nation}>
              {group.counties.map(county => <option key={county} value={county}>{county}</option>)}
            </optgroup>)}
          </select>
          <p className="book-hint" id="booking-county-hint">This event is only open to people living in the UK.</p>
        </div>
        <div className="book-field">
          <label htmlFor="booking-participant-type">Participant type</label>
          <select id="booking-participant-type" required value={value.participantType}
            onChange={e => update("participantType", e.target.value)}>
            <option value="" disabled>Select participant type</option>
            {participantTypes.map(type => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>
      </div>
    </section>

    <section className="book-form-section" aria-labelledby="details-interview">
      <div className="book-form-section-head">
        <h3 id="details-interview">Your interview</h3>
        <p>Choose the discussion area for your six-minute conversation.</p>
      </div>
      <div className="book-field">
        <label htmlFor="booking-topic">Discussion area</label>
        <select id="booking-topic" required aria-describedby="booking-topic-hint" value={topicSelectValue}
          onChange={e => {
            if (e.target.value === otherTopicOption) { setCustomTopic(true); update("topic", ""); }
            else { setCustomTopic(false); update("topic", e.target.value); }
          }}>
          <option value="" disabled>Select a discussion area</option>
          {discussionTopicGroups.map(group => <optgroup key={group.label} label={group.label}>
            {group.topics.map(topic => <option key={topic} value={topic}>{topic}</option>)}
          </optgroup>)}
          <option value={otherTopicOption}>{otherTopicOption}</option>
        </select>
        <p className="book-hint" id="booking-topic-hint">Pick one discussion area for your interview.</p>
      </div>
      <div className="book-field">
        <label htmlFor="booking-topic-other">Topic of your choice{topicSelectValue === otherTopicOption ? "" : <span className="book-optional"> Optional</span>}</label>
        <input id="booking-topic-other" required={topicSelectValue === otherTopicOption} maxLength={500} placeholder="Type a topic of your own"
          aria-describedby="booking-topic-other-hint" value={typedTopic ? value.topic : ""}
          onChange={e => { setCustomTopic(true); update("topic", e.target.value); }} />
        <p className="book-hint" id="booking-topic-other-hint">If your topic is not listed, type it here instead of choosing a discussion area.</p>
      </div>
      <div className="book-fields">
        <div className="book-field">
          <label htmlFor="booking-language">Preferred language <span className="book-optional">Optional</span></label>
          <input id="booking-language" autoComplete="language" maxLength={80} value={value.language} onChange={e => update("language", e.target.value)} />
        </div>
        <div className="book-field">
          <label htmlFor="booking-accessibility">Accessibility needs <span className="book-optional">Optional</span></label>
          <input id="booking-accessibility" maxLength={500} value={value.accessibility} onChange={e => update("accessibility", e.target.value)} />
        </div>
      </div>
      <details className="book-profile">
        <summary>Add optional profile details</summary>
        <div className="book-profile-body">
          <div className="book-field">
            <label htmlFor="booking-organisation">Organisation or role</label>
            <input id="booking-organisation" autoComplete="organization" maxLength={150} value={value.organisation} onChange={e => updateProfile("organisation", e.target.value)} />
          </div>
          <div className="book-field">
            <label htmlFor="booking-bio">Short biography</label>
            <textarea id="booking-bio" rows={3} maxLength={1000} value={value.biography} onChange={e => updateProfile("biography", e.target.value)} />
          </div>
        </div>
      </details>
    </section>

    <fieldset className="book-form-section book-consents">
      <legend>Participation and consent</legend>
      <p className="book-consents-lede">All four are required to confirm your booking. <a href="/privacy/" target="_blank" rel="noreferrer">Read the privacy notice (opens a new tab)</a></p>
      {consentTerms.map(term => <label key={term.kind} className="book-consent">
        <input type="checkbox" required checked={value.consents[term.kind] === term.version}
          onChange={e => onChange({ ...value, consents: { ...value.consents, [term.kind]: e.target.checked ? term.version : "" } })} />
        <span>{term.wording}</span>
      </label>)}
    </fieldset>
  </div>;
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Arrow } from "@/components/ui/Arrow";
import { Check } from "@/components/ui/Marks";
import { CONTACT_TOPICS } from "@/constants/contact";
import { useContactForm } from "@/hooks/useContactForm";
import { isContactTopic, validateContact, type ContactErrors } from "@/lib/contactValidation";
import { cn } from "@/lib/utils";
import type { ContactFormData } from "@/types/contact.types";

type TextField = "name" | "email" | "message";

const INITIAL_FIELDS: ContactFormData = { name: "", email: "", message: "", topic: "strona" };
const FIELD_ORDER: readonly TextField[] = ["name", "email", "message"];

export function ContactForm({ initialTopic }: { initialTopic?: string }) {
  const { formState, handleSubmit } = useContactForm();
  const [fields, setFields] = useState<ContactFormData>({
    ...INITIAL_FIELDS,
    topic: initialTopic && isContactTopic(initialTopic) ? initialTopic : "strona",
  });
  const [errors, setErrors] = useState<ContactErrors>({});
  const inputs = useRef<Partial<Record<TextField, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const submitting = useRef(false);
  const successHeading = useRef<HTMLHeadingElement | null>(null);
  const isSending = formState.status === "loading";

  const setText = (key: TextField, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    if (value.trim()) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // Move focus to the success heading once it has mounted, so assistive tech announces it.
  useEffect(() => {
    if (formState.status === "success") successHeading.current?.focus();
  }, [formState.status]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending || submitting.current) return;
    const found = validateContact(fields);
    const firstBroken = FIELD_ORDER.find((key) => found[key]);
    if (firstBroken) {
      // Flush the error state synchronously so aria-invalid/aria-describedby and the
      // error text exist in the DOM before we move focus, not after.
      flushSync(() => setErrors(found));
      inputs.current[firstBroken]?.focus();
      return;
    }
    setErrors(found);
    submitting.current = true;
    try {
      const website = (event.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
      await handleSubmit({ ...fields, name: fields.name.trim(), email: fields.email.trim(), message: fields.message.trim(), ...(website && { website }) });
    } finally {
      submitting.current = false;
    }
  };

  if (formState.status === "success") {
    return (
      <div className="bp-note bp-sent" role="status" aria-live="polite">
        <h2 ref={successHeading} tabIndex={-1}>
          <Check />
          Zapytanie wysłane
        </h2>
        <p>
          Odpowiemy na <strong>{fields.email.trim()}</strong> w ciągu 24 godzin w dni robocze.
        </p>
      </div>
    );
  }

  const errorFor = (key: TextField) =>
    errors[key] && (
      <p id={`contact-${key}-error`} className="bp-err">
        {errors[key]}
      </p>
    );

  return (
    <form className="bp-form" onSubmit={onSubmit} noValidate aria-busy={isSending}>
      {/* honeypot: hidden from people and assistive tech; bots that fill every field get a silent "ok" from the API */}
      <div className="bp-hp" aria-hidden="true">
        <label htmlFor="contact-website">Strona www</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <div className={cn("bp-field", errors.name && "bp-invalid")}>
        <label htmlFor="contact-name">Imię</label>
        <input
          ref={(node) => {
            inputs.current.name = node;
          }}
          id="contact-name"
          name="name"
          type="text"
          placeholder="Jak się do Ciebie zwracać?"
          autoComplete="given-name"
          maxLength={100}
          required
          value={fields.name}
          onChange={(event) => setText("name", event.target.value)}
          aria-invalid={errors.name ? "true" : undefined}
          aria-describedby={errors.name ? "contact-name-error" : undefined}
        />
        {errorFor("name")}
      </div>

      <div className={cn("bp-field", errors.email && "bp-invalid")}>
        <label htmlFor="contact-email">Adres e-mail</label>
        <input
          ref={(node) => {
            inputs.current.email = node;
          }}
          id="contact-email"
          name="email"
          type="email"
          placeholder="nazwa@firma.pl"
          autoComplete="email"
          maxLength={254}
          required
          value={fields.email}
          onChange={(event) => setText("email", event.target.value)}
          aria-invalid={errors.email ? "true" : undefined}
          aria-describedby={errors.email ? "contact-email-error contact-email-hint" : "contact-email-hint"}
        />
        <p id="contact-email-hint" className="bp-hint">
          Użyjemy go tylko do odpowiedzi na to zapytanie.
        </p>
        {errorFor("email")}
      </div>

      <div className="bp-field">
        <label htmlFor="contact-topic">Czego potrzebujesz?</label>
        <select
          id="contact-topic"
          name="topic"
          value={fields.topic}
          onChange={(event) => {
            const value = event.target.value;
            if (isContactTopic(value)) setFields((prev) => ({ ...prev, topic: value }));
          }}
        >
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic.value} value={topic.value}>
              {topic.label}
            </option>
          ))}
        </select>
      </div>

      <div className={cn("bp-field", errors.message && "bp-invalid")}>
        <label htmlFor="contact-message">Wiadomość</label>
        <textarea
          ref={(node) => {
            inputs.current.message = node;
          }}
          id="contact-message"
          name="message"
          placeholder="Czym zajmuje się Twoja firma i co ma robić strona?"
          maxLength={5000}
          required
          value={fields.message}
          onChange={(event) => setText("message", event.target.value)}
          aria-invalid={errors.message ? "true" : undefined}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
        />
        {errorFor("message")}
      </div>

      <button className="bp-row-act bp-row-act--primary bp-submit" type="submit" aria-disabled={isSending ? "true" : undefined}>
        {isSending ? (
          <>
            Wysyłamy…
            <span className="bp-load" aria-hidden="true" />
          </>
        ) : (
          <>
            Wyślij zapytanie
            <Arrow />
          </>
        )}
      </button>
      <p className="bp-form-note">
        Wysyłając formularz, przekazujesz nam imię, e-mail i treść wiadomości, żebyśmy mogli odpowiedzieć. Szczegóły
        w <Link href="/polityka-prywatnosci">polityce prywatności</Link>.
      </p>
      <p className="bp-form-status" role="alert">
        {formState.status === "error" && (
          <>
            Nie udało się wysłać wiadomości. Spróbuj jeszcze raz albo napisz na{" "}
            <a href="mailto:kontakt@blueport.studio">kontakt@blueport.studio</a> lub zadzwoń:{" "}
            <a href="tel:+48534287233">+48&nbsp;534&nbsp;287&nbsp;233</a>.
          </>
        )}
      </p>
    </form>
  );
}

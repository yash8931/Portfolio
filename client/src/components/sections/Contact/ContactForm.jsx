import { useState } from "react";
import emailjs from "@emailjs/browser";

const initialForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

// Upper limits keep a single request from carrying an oversized payload.
const LIMITS = {
  name: 80,
  email: 254,
  subject: 120,
  message: 2000,
};

const COOLDOWN_MS = 60 * 1000;

const ERROR_MESSAGES = {
  error: "Something went wrong. Please try again.",
  invalid: "Please fill in every field before sending.",
  limited: "Please wait a minute before sending another message.",
};

// Single-line fields must not contain line breaks or control characters.
const cleanLine = (value, limit) =>
  value
    .replace(/\p{Cc}+/gu, " ")
    .trim()
    .slice(0, limit);

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

function ContactForm() {
  const [form, setForm] = useState(initialForm);
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("idle");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (status === "loading") return;

    // Hidden field: people never see it, so only bots fill it in.
    if (website) {
      setStatus("success");
      setForm(initialForm);
      return;
    }

    const name = cleanLine(form.name, LIMITS.name);
    const email = cleanLine(form.email, LIMITS.email);
    const subject = cleanLine(form.subject, LIMITS.subject);
    const message = form.message.trim().slice(0, LIMITS.message);

    if (!name || !email || !subject || !message) {
      setStatus("invalid");
      return;
    }

    setStatus("loading");

    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_name: "Yashendra",
          from_name: name,
          from_email: email,
          subject,
          message,
          reply_to: email,
        },
        {
          publicKey: EMAILJS_PUBLIC_KEY,
          blockHeadless: true,
          limitRate: {
            id: "contact-form",
            throttle: COOLDOWN_MS,
          },
        },
      );

      setStatus("success");
      setForm(initialForm);
    } catch (error) {
      setStatus(error?.status === 429 ? "limited" : "error");
    }
  };

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-(--shadow-sm) sm:p-8">
      <div className="mb-7">
        <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
          Send me a message
        </h2>

        <p className="mt-2 text-xs leading-5 text-slate-500">
          Fill out the form below and I'll get back to you as soon as possible.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Spam trap, hidden from people and screen readers */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            type="text"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {/* Name + Email */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="text-xs font-semibold text-slate-700"
            >
              Your Name
            </label>

            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              maxLength={LIMITS.name}
              autoComplete="name"
              onChange={handleChange}
              placeholder="John Doe"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="text-xs font-semibold text-slate-700"
            >
              Email Address
            </label>

            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              maxLength={LIMITS.email}
              autoComplete="email"
              onChange={handleChange}
              placeholder="john@example.com"
              required
              className={inputClass}
            />
          </div>
        </div>

        {/* Subject */}
        <div>
          <label
            htmlFor="subject"
            className="text-xs font-semibold text-slate-700"
          >
            Subject
          </label>

          <input
            id="subject"
            name="subject"
            type="text"
            value={form.subject}
            maxLength={LIMITS.subject}
            autoComplete="off"
            onChange={handleChange}
            placeholder="Let's work together"
            required
            className={inputClass}
          />
        </div>

        {/* Message */}
        <div>
          <label
            htmlFor="message"
            className="text-xs font-semibold text-slate-700"
          >
            Message
          </label>

          <textarea
            id="message"
            name="message"
            value={form.message}
            maxLength={LIMITS.message}
            onChange={handleChange}
            placeholder="Tell me a little about your project..."
            rows={6}
            required
            className={`${inputClass} resize-none`}
          />
        </div>

        {/* Success */}
        {status === "success" && (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-600">
            ✓ Message sent successfully!
          </div>
        )}

        {/* Error */}
        {ERROR_MESSAGES[status] && (
          <div
            role="alert"
            className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-medium text-red-600"
          >
            ✕ {ERROR_MESSAGES[status]}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {status === "loading" ? "Sending..." : "Send Message"}

          {status !== "loading" && <span>→</span>}
        </button>
      </form>
    </div>
  );
}

export default ContactForm;

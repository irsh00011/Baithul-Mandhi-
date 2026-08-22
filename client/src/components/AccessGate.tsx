import { FormEvent } from "react";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { normalizePin } from "@/lib/access";
import { BRAND } from "@/lib/branding";

const LOGO = BRAND.logo;
const TEXTURE = BRAND.texture;

type AccessGateProps = {
  pin: string;
  setPin: (value: string) => void;
  error: string;
  onUnlock: (event: FormEvent) => void;
};

export function AccessGate({ pin, setPin, error, onUnlock }: AccessGateProps) {
  return <div className="access-gate" style={{ backgroundImage: `linear-gradient(120deg, rgba(255,250,239,.95), rgba(249,239,216,.9)), url(${TEXTURE})` }}>
    <section className="access-card" aria-labelledby="access-title">
      <img src={LOGO} alt="Bait Al Mandi Restaurant" className="access-logo" />
      <div className="access-icon"><LockKeyhole size={24} /></div>
      <p className="access-kicker">Protected demo</p>
      <h1 id="access-title">Enter security PIN</h1>
      <p>This waiting-list application is protected. Enter the PIN supplied by the owner to continue.</p>
      <form onSubmit={onUnlock} className="access-form">
        <label>Security PIN
          <input aria-label="Security PIN" aria-invalid={Boolean(error)} aria-describedby={error ? "access-error" : undefined} inputMode="numeric" enterKeyHint="go" autoComplete="current-password" type="password" maxLength={8} autoFocus value={pin} onChange={(event) => setPin(normalizePin(event.target.value))} placeholder="Enter PIN" />
        </label>
        <button className="primary-button" type="submit">Enter securely <ArrowRight size={18} /></button>
      </form>
      {error && <div id="access-error" className="access-error" role="alert"><ShieldCheck size={16} aria-hidden="true" /> {error}</div>}
      <small>{BRAND.location} · Ask the owner for access.</small>
    </section>
  </div>;
}

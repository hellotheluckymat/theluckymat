import { HEARD } from "@/lib/attribution";
import s from "./nye.module.css";

// "Where did you find us?" and postcode. Tells us which posts and suburbs to spend on.
export default function FoundUs({ required }: { required: boolean }) {
  return (
    <>
      <label className={s.field}>
        Where did you find us?{required ? "" : " (optional)"}
        <select name="heard" defaultValue="" required={required}>
          <option value="" disabled={required}>
            Pick one
          </option>
          {HEARD.map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className={s.field}>
        Postcode (optional)
        <input name="postcode" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="postal-code" />
      </label>
    </>
  );
}

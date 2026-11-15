"use client";

import { useState } from "react";
import FormField from "@/components/forms/FormField";
import styles from "./PasswordField.module.css";

type PasswordFieldProps = {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  variant: "login" | "signup";
};

export default function PasswordField({
  id,
  name,
  label,
  autoComplete,
  placeholder,
  value,
  onChange,
  required = false,
  variant,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const frameClass = variant === "login" ? styles.loginFrame : styles.signupFrame;
  const inputClass = variant === "login" ? styles.loginInput : styles.signupInput;
  const toggleClass = variant === "login" ? styles.loginToggle : styles.signupToggle;

  return (
    <FormField id={id} label={label}>
      <div className={`${styles.inputFrame} ${frameClass}`}>
        <input
          className={`${styles.input} ${inputClass}`}
          id={id}
          name={name}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required={required}
        />
        <button
          className={`${styles.visibilityToggle} ${toggleClass}`}
          type="button"
          aria-label={isVisible ? "パスワードを隠す" : "パスワードを表示"}
          aria-pressed={isVisible}
          aria-controls={id}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          <span
            className={`${styles.eyeIcon} ${isVisible ? styles.eyeOpenIcon : styles.eyeClosedIcon}`}
            aria-hidden="true"
          />
        </button>
      </div>
    </FormField>
  );
}

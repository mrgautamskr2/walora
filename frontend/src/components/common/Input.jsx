import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function Input({
  label,
  labelAction,
  error,
  hint,
  icon: Icon,
  suffix,
  type = 'text',
  id,
  className = '',
  inputClassName = '',
  required = false,
  ...rest
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;
  const hasIcon = Boolean(Icon);
  const hasTail = Boolean(suffix) || isPassword;

  return (
    <div className={`field${error ? ' field--error' : ''}${className ? ` ${className}` : ''}`}>
      {(label || labelAction) && (
        <div className="field__top">
          {label ? (
            <label className="field__label" htmlFor={inputId}>
              {label}
              {required && <span className="field__req">*</span>}
            </label>
          ) : (
            <span />
          )}
          {labelAction}
        </div>
      )}
      <div
        className={`input-shell${hasIcon ? ' input-shell--icon' : ''}${hasTail ? ' input-shell--tail' : ''}`}
      >
        {Icon && <Icon className="input-shell__icon" size={17} aria-hidden="true" />}
        <input
          id={inputId}
          type={resolvedType}
          className={`input${inputClassName ? ` ${inputClassName}` : ''}`}
          aria-invalid={error ? 'true' : undefined}
          {...rest}
        />
        {suffix && <span className="input-shell__suffix">{suffix}</span>}
        {isPassword && (
          <button
            type="button"
            className="input-shell__toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {error ? (
        <p className="field__error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field__hint">{hint}</p>
      ) : null}
    </div>
  );
}

import type { TFunction } from "i18next";
import type {
  Control,
  FieldErrors,
  FieldPath,
  FieldValues,
  UseFormRegister,
} from "react-hook-form";
import { Controller } from "react-hook-form";
import type { Country } from "react-phone-number-input";
import PhoneInput from "react-phone-number-input";
import { FormField } from "./FormField";

interface IdentityFieldsProps<T extends FieldValues> {
  register: UseFormRegister<T>;
  control: Control<T>;
  errors: FieldErrors<T>;
  t: TFunction;
  defaultCountry: Country;
  labelClassName: string;
  inputClassName: string;
  phoneClassName: string;
  phoneWrapperClassName?: string;
  errorClass: string;
  normalClass: string;
  requiredAsterisk?: boolean;
}

const messageOf = (error: unknown): string | undefined => {
  const message = (error as { message?: unknown } | undefined)?.message;
  return message === undefined ? undefined : String(message);
};

/** The four identity fields shared by the consultation and application forms. */
export function IdentityFields<T extends FieldValues>({
  register,
  control,
  errors,
  t,
  defaultCountry,
  labelClassName,
  inputClassName,
  phoneClassName,
  phoneWrapperClassName = "",
  errorClass,
  normalClass,
  requiredAsterisk = false,
}: IdentityFieldsProps<T>) {
  const path = (name: string) => name as FieldPath<T>;
  const errorFor = (error: unknown) => {
    const message = messageOf(error);
    return message ? t(`errors.${message}`) : undefined;
  };
  const fieldClass = (error: unknown) => `${inputClassName} ${error ? errorClass : normalClass}`;

  return (
    <>
      <FormField
        label={`${t("form.first_name")}${requiredAsterisk ? " *" : ""}`}
        className="min-w-0 space-y-2"
        labelClassName={labelClassName}
        error={errorFor(errors[path("firstName")])}
      >
        {({ id, describedBy }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            {...register(path("firstName"))}
            type="text"
            autoComplete="given-name"
            maxLength={256}
            className={fieldClass(errors[path("firstName")])}
          />
        )}
      </FormField>

      <FormField
        label={`${t("form.last_name")}${requiredAsterisk ? " *" : ""}`}
        className="min-w-0 space-y-2"
        labelClassName={labelClassName}
        error={errorFor(errors[path("lastName")])}
      >
        {({ id, describedBy }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            {...register(path("lastName"))}
            type="text"
            autoComplete="family-name"
            maxLength={256}
            className={fieldClass(errors[path("lastName")])}
          />
        )}
      </FormField>

      <FormField
        label={`${t("form.email")}${requiredAsterisk ? " *" : ""}`}
        className="min-w-0 space-y-2"
        labelClassName={labelClassName}
        error={errorFor(errors[path("email")])}
      >
        {({ id, describedBy }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            {...register(path("email"))}
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            className={fieldClass(errors[path("email")])}
          />
        )}
      </FormField>

      <FormField
        label={`${t("form.phone")}${requiredAsterisk ? " *" : ""}`}
        className="min-w-0 space-y-2"
        labelClassName={labelClassName}
        error={errorFor(errors[path("phone")])}
      >
        {({ id, describedBy }) => (
          <div className={phoneWrapperClassName || undefined} dir="ltr">
            <Controller
              name={path("phone")}
              control={control}
              render={({ field }) => (
                <PhoneInput
                  {...field}
                  id={id}
                  aria-describedby={describedBy}
                  value={field.value as string}
                  international
                  countryCallingCodeEditable={false}
                  defaultCountry={defaultCountry}
                  className={`${phoneClassName} ${
                    errors[path("phone")] ? errorClass : normalClass
                  }`}
                />
              )}
            />
          </div>
        )}
      </FormField>
    </>
  );
}

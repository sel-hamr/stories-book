"use client";

import { useMessages } from "../../i18n/client";
import type { PaymentMethod } from "../../payments/index";

/** The online payment methods offered, as radio buttons named `method`. */
export function PaymentChoice({ methods }: { methods: PaymentMethod[] }) {
  const { paymentMethods, printing } = useMessages();
  if (methods.length < 2) {
    return <input type="hidden" name="method" value={methods[0] ?? "card"} />;
  }
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px]">
      <legend className="mb-2 text-[13px] text-muted-foreground">{printing.payWith}</legend>
      {methods.map((method, index) => (
        <label key={method} className="inline-flex items-center gap-2">
          <input
            type="radio"
            name="method"
            value={method}
            defaultChecked={index === 0}
            className="accent-forest"
          />
          {paymentMethods[method]}
        </label>
      ))}
    </fieldset>
  );
}

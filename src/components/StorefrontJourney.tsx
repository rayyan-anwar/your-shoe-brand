"use client";

import { useState, type ReactNode } from "react";

const steps = [
  { label: "Discover", title: "Find your next favourite.", detail: "Explore footwear across trusted labels, independent sellers and everyday essentials.", number: "01" },
  { label: "Compare", title: "The right fit, clearly.", detail: "Compare styles, seller details and published prices before you decide.", number: "02" },
  { label: "Choose", title: "Make it your pair.", detail: "Open product details, check availability and choose the size and quantity that work for you.", number: "03" },
  { label: "Checkout", title: "From selection to doorstep.", detail: "A straightforward marketplace journey with order updates and seller fulfilment.", number: "04" },
];

export default function StorefrontJourney({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(0);
  return (
    <div className="shop-hero-visual vayro-journey" aria-label="Interactive VAYRO shopping journey">
      <div className="vayro-journey-top"><span>THE VAYRO EDIT</span><span>01 / 04</span></div>
      <div className="vayro-isometric-stage">
        <div className="vayro-iso-shadow" />
        <div className="vayro-iso-platform platform-back" />
        <div className="vayro-iso-platform platform-mid" />
        <div className="vayro-iso-platform platform-front" />
        <div className="vayro-iso-product">{children}</div>
        <span className="vayro-iso-orbit orbit-one" />
        <span className="vayro-iso-orbit orbit-two" />
        <span className="vayro-iso-index">{steps[active].number}</span>
      </div>
      <div className="vayro-journey-copy" aria-live="polite">
        <span>{steps[active].label} THE MARKETPLACE</span>
        <strong>{steps[active].title}</strong>
        <p>{steps[active].detail}</p>
      </div>
      <div className="vayro-journey-tabs" role="tablist" aria-label="Explore the VAYRO shopping journey">
        {steps.map((step, index) => (
          <button key={step.number} type="button" role="tab" aria-selected={active === index} className={active === index ? "is-active" : ""} onClick={() => setActive(index)}>
            <span>{step.number}</span>{step.label}
          </button>
        ))}
      </div>
    </div>
  );
}

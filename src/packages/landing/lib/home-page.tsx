"use client";

import { ColorModeSwitch } from "../../color-mode/index";
import { useMessages } from "../../i18n/client";
import { useSmoothScroll } from "../../motion-kit/index";
import { Questions } from "./faq";
import { FinalCta } from "./final-cta";
import { Footer } from "./footer";
import { Hero } from "./hero";
import { Nav } from "./nav";
import { Pricing } from "./pricing";
import { Process } from "./process";
import { Proof } from "./proof";
import { Showcase } from "./showcase";
import { Statement } from "./statement";
import { Tools } from "./tools";
import { UseCases } from "./use-cases";

export function HomePage() {
  useSmoothScroll();
  const { common } = useMessages();
  return (
    <>
      <a href="#main-content" className="skip-to-content">
        {common.skipToContent}
      </a>
      <span id="top" className="sr-only" />
      <Nav />
      <main id="main-content">
        <Hero />
        <Statement />
        <Showcase />
        <Process />
        <Tools />
        <UseCases />
        <Proof />
        <Pricing />
        <Questions />
        <FinalCta />
      </main>
      <Footer />
      <ColorModeSwitch />
    </>
  );
}

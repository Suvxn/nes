"use client";

import Lenis from "lenis";
import { useEffect, useRef } from "react";
import {useScroll} from "framer-motion";

import Hero from "@/components/hero";
import Event from "@/components/event";
import WhoWeAre from "@/components/who-we-are";
import OnDemand from "@/components/on-demand";
import TheTutors from "@/components/the-tutors";
import TheTeam from "@/components/the-team";
import WhySponsorUs from "@/components/why-sponsor-us";
import FAQs from "@/components/faqs";
import Footer from "@/components/footer";
import Footer2 from "@/components/footer2";


export default function App() {
  const container = useRef<HTMLDivElement | null>(null);
  const container1 = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
      const lenis = new Lenis({
        lerp: 0.08,
        smoothWheel: true,
      });

      let rafId = 0;
      function raf(time: number) {
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      }
      rafId = requestAnimationFrame(raf);

      const syncModalState = () => {
        if (document.documentElement.dataset.nesModalOpen === "true") {
          lenis.stop();
        } else {
          lenis.start();
        }
      };

      const observer = new MutationObserver(syncModalState);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-nes-modal-open"],
      });
      syncModalState();

      return () => {
        observer.disconnect();
        cancelAnimationFrame(rafId);
        lenis.destroy();
      };
    },[]);
    const { scrollYProgress } = useScroll({
      target: container,
      offset: ["start start", "end end"],
    });

    const { scrollYProgress: scrollYProgress1 } = useScroll({
      target: container1,
      offset: ["start start", "end end"],
    });

    return(
      <>
      <div
      className = "relative"
      ref={container}>
        <Hero scrollYProgress={scrollYProgress}/>
        <Event scrollYProgress={scrollYProgress}/>
      </div>
      <WhoWeAre/>
      <div
				ref={container1}
				className="relative">
				<OnDemand scrollYProgress={scrollYProgress1} />
				<TheTutors scrollYProgress={scrollYProgress1} />
			</div>
      <WhySponsorUs />
      <TheTeam />
      <FAQs />
      <Footer />
      <Footer2 />
      
      
      </>
    )
}
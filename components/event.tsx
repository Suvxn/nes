import { Slider } from "@/components";
import { motion, MotionValue, useTransform } from "framer-motion";

export default function Event({
	scrollYProgress,
}: {
	scrollYProgress: MotionValue<number>;
}) {
	const rotate = useTransform(scrollYProgress, [0, 1], [5, 0]);
	const scale = useTransform(scrollYProgress, [0, 1], [0.8, 1]);
	return (
		<motion.div
			id="events"
			style={{ scale, rotate }}
			className="sticky left-0 top-0 min-h-screen w-full bg-eventBgColor">
			<div className="flex w-full flex-col items-start justify-between gap-5 px-4 pt-28 sm:flex-row sm:items-center sm:px-6 sm:pt-40 lg:px-10 lg:pt-60">
				<span className="flex text-[clamp(7rem,24vw,12.5rem)] uppercase leading-none font-humaneMedium text-white">
					{"events".split("").map((item: string, i: number) => (
						<motion.p
							initial={{ y: "100%" }}
							whileInView={{ y: 0 }}
							transition={{
								delay: i * 0.05,
								duration: 0.5,
								ease: [0.4, 0, 0.2, 1],
							}}
							viewport={{ once: true }}
							key={i}>
							{item}
						</motion.p>
					))}
				</span>
				<h1 className="text-[22px] font-helveticaNeue leading-[0.9] text-white uppercase text-right">
  Where bold ideas meet <br /> the{" "}
  <span className="text-[32px] font-bodoniseventytwo leading-[0.9] lowercase text-nes-gold">
    visionary minds
  </span>
  <br />
  shaping the future of{" "}
  <span className="text-[32px] font-bodoniseventytwo leading-[0.9] lowercase text-nes-green">
    business.
  </span>
</h1>
			</div>
			<Slider />
		</motion.div>
	);
}

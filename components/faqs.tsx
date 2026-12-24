
"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import AnimatedText from "./animated-text";
import { faqItems } from "@/constants";

export default function FAQs() {
	const sectionRef = useRef<HTMLElement | null>(null);
	const [activeIndex, setActiveIndex] = useState<number | null>(0);
	const { scrollYProgress } = useScroll({
		target: sectionRef,
		offset: ["start end", "end start"],
	});
	const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.96, 1, 0.96]);
	const rotate = useTransform(scrollYProgress, [0, 0.5, 1], [2, 0, -2]);

	return (
		<motion.section
			id="faqs"
			ref={sectionRef}
			style={{ scale, rotate }}
			className="relative w-full overflow-hidden bg-[#071A17] px-6 py-28 text-[#F2EEE5] sm:px-10 lg:px-16 lg:py-36"
		>

			{/* Background typography */}
			<div className="pointer-events-none absolute -right-10 top-20 select-none font-humaneMedium text-[35vw] leading-none text-[#0D3027]/50">
				?
			</div>

			{/* Header */}
			<div className="relative z-10 mb-24 flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
				<div>
					<motion.p
						initial={{ opacity: 0, y: 20 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ duration: 0.7 }}
						className="mb-5 font-helveticaNeue text-sm uppercase tracking-[0.3em] text-[#D6B56D]"
					>
						Frequently Asked Questions
					</motion.p>

					<div className="overflow-hidden">
						<AnimatedText
							text="The Answers"
							className="text-[clamp(5rem,14vw,14rem)] uppercase leading-[0.75] text-[#F2EEE5]"
						/>
					</div>
				</div>

				<motion.p
					initial={{ opacity: 0, y: 30 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.8, delay: 0.2 }}
					className="max-w-sm font-helveticaNeue text-base uppercase leading-relaxed tracking-wide text-[#A6B6AD]"
				>
					Everything you need to know about the
					National Entrepreneurship Summit.
				</motion.p>
			</div>

			{/* FAQ list */}
			<div className="relative z-10 space-y-3">
				{faqItems.map((item, index) => {
					const isOpen = activeIndex === index;

					return (
						<motion.div
							key={index}
							initial={{ opacity: 0, y: 100 }}
							whileInView={{ opacity: 1, y: 0 }}
							viewport={{ once: true, amount: 0.25 }}
							transition={{
								duration: 0.7,
								delay: index * 0.18,
								ease: [0.22, 1, 0.36, 1],
							}}
							className="rounded-2xl bg-white/[0.03] px-5 sm:px-7"
						>
							<button
								onClick={() =>
									setActiveIndex(isOpen ? null : index)
								}
								className="group flex w-full items-center justify-between gap-6 py-8 text-left sm:py-10"
								aria-expanded={isOpen}
							>
								<div className="flex items-start gap-5 sm:gap-10">
									<span
										className={`pt-2 font-helveticaNeue text-sm transition-colors duration-300 ${
											isOpen
												? "text-[#D6B56D]"
												: "text-[#A6B6AD]"
										}`}
									>
										{String(index + 1).padStart(2, "0")}
									</span>

									<h3
										className={`max-w-4xl font-humaneMedium text-[clamp(2rem,5vw,5rem)] uppercase leading-[0.9] transition-colors duration-300 ${
											isOpen
												? "text-[#F2EEE5]"
												: "text-[#A6B6AD] group-hover:text-[#F2EEE5]"
										}`}
									>
										{item.question}
									</h3>
								</div>

								<motion.span
									animate={{
										rotate: isOpen ? 45 : 0,
										color: isOpen ? "#D6B56D" : "#A6B6AD",
									}}
									transition={{ duration: 0.35 }}
									className="shrink-0 font-helveticaNeue text-4xl font-light"
								>
									+
								</motion.span>
							</button>

							<AnimatePresence initial={false}>
								{isOpen && (
									<motion.div
										initial={{ height: 0, opacity: 0 }}
										animate={{ height: "auto", opacity: 1 }}
										exit={{ height: 0, opacity: 0 }}
										transition={{
											height: {
												duration: 0.5,
												ease: [0.22, 1, 0.36, 1],
											},
											opacity: { duration: 0.3 },
										}}
										className="overflow-hidden"
									>
										<div className="flex pb-10 pl-10 sm:pl-20">
											<motion.p
												initial={{ y: 20 }}
												animate={{ y: 0 }}
												transition={{ duration: 0.4, delay: 0.1 }}
												className="max-w-3xl font-helveticaNeue text-base leading-relaxed text-[#A6B6AD] sm:text-lg"
											>
												{item.answer}
											</motion.p>
										</div>
									</motion.div>
								)}
							</AnimatePresence>
						</motion.div>
					);
				})}
			</div>

		</motion.section>
	);
}

"use client";

import { AnimatedText } from "@/components";
import { motion } from "framer-motion";
import Image from "next/image";
import { logo, nitRkl } from "@/public";

export default function Footer2() {
	return (
		<div id="get-in-touch" className="w-full min-h-screen bg-greenColor pt-20">
			<div className="w-full flex items-center justify-between gap-5 p-10 min-h-screen">
				<div className="w-1/2 flex flex-col justify-between gap-5 relative h-full">
					<div className="flex flex-col">
						<AnimatedText
							text="Get In"
							className="text-[250px] text-[#1c1c1c] overflow-hidden leading-[0.85]"
						/>
						<AnimatedText
							text="Touch."
							className="text-[250px] text-[#1c1c1c] overflow-hidden leading-[0.85]"
						/>
					</div>

					<div className="w-full flex justify-end items-end">
						<motion.p className="w-1/2 leading-tight text-lg uppercase font-helveticaNeue text-[#1c1c1c]">
							Have questions about NES 2027? Reach out to our team.
							We&apos;re here to help you.
						</motion.p>
					</div>
				</div>

				<div className="w-1/2 h-full flex flex-col justify-center items-start gap-10">
					<div className="w-full border-b border-[#1c1c1c]/30 pb-8">
						<AnimatedText
							text="Email"
							className="text-[200px] text-[#1c1c1c] leading-[0.85] overflow-hidden"
						/>
						<a
							href="mailto:nes@ecellnitrkl.in"
							className="font-helveticaNeue text-xl  text-[#1c1c1c] underline underline-offset-4">
							nes@ecellnitrkl.in
						</a>
					</div>

					<div className="w-full">
						<AnimatedText
							text="Phone"
							className="text-[200px] text-[#1c1c1c] leading-[0.85] overflow-hidden"
						/>

						<div className="mt-5 flex flex-col gap-5 font-helveticaNeue text-lg uppercase text-[#1c1c1c]">
							<a href="tel:+918766674949">
								+91 87666 74949 — Dipanshu
							</a>
							<a href="tel:+916397151191">
								+91 63971 51191 — Aryan
							</a>
							<a href="tel:+918602886203">
								+91 86028 86203 — Harshvardhan
							</a>
						</div>
					</div>
				</div>
			</div>
			<footer className="bg-[#111111] px-6 text-white sm:px-[5vw]">
				<div className="flex min-h-28 items-center justify-between gap-6 border-t border-white/10 py-6">
					<p className="font-helveticaNeue text-xs sm:text-sm">
						@National Entrepreneurship Summit (NES)
					</p>
					<div className="flex items-center gap-5">
						<Image
							src={nitRkl}
							alt="NIT Rourkela"
							width={56}
							height={56}
							className="h-10 w-10 object-contain"
						/>
						<span aria-hidden="true" className="h-10 w-px bg-white/25" />
						<Image
							src={logo}
							alt="NES"
							width={123}
							height={56}
							className="h-8 w-auto object-contain"
						/>
					</div>
				</div>
				</footer>
		</div>
	);
}


"use client";

import { AnimatedText } from "@/components";
import { motion } from "framer-motion";

export default function WhySponsorUs() {
	return (
		<>
			<div id="why-sponsor-us" className="w-full h-screen bg-greenColor pt-20">
				<div className="w-full flex items-center justify-between gap-5 p-10 h-full">
					<div className="w-1/2 flex flex-col justify-between gap-5 relative h-full">
						<div className="flex flex-col">
							<AnimatedText
								text="Why Sponsor"
								className="text-[250px] text-[#1c1c1c] overflow-hidden leading-[0.85]"
							/>
							<AnimatedText
								text="NES 2027 ?"
								className="text-[250px] text-[#1c1c1c] overflow-hidden leading-[0.85]"
							/>
						</div>

						<div className="w-full flex justify-end items-end">
							<motion.p className="w-1/2 leading-tight text-lg uppercase font-helveticaNeue text-[#1c1c1c]">
								Connect your brand with innovators, entrepreneurs, and the
								next generation of leaders.
							</motion.p>
						</div>
					</div>

					<div className="w-1/2 h-full flex flex-col justify-center items-center">
						<AnimatedText
							text="Visibility"
							className="text-[200px] text-[#1c1c1c] leading-[0.85] overflow-hidden"
						/>
						<AnimatedText
							text="Talent"
							className="text-[200px] text-[#1c1c1c] leading-[0.85] overflow-hidden"
						/>
						<AnimatedText
							text="Innovation"
							className="text-[200px] text-[#1c1c1c] leading-[0.85] overflow-hidden"
						/>
						<AnimatedText
							text="Opportunity"
							className="text-[200px] text-[#1c1c1c] leading-[0.85] overflow-hidden"
						/>
					</div>
				</div>
			</div>
		</>
	);
}

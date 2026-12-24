import { AnimatedText } from "@/components";
import { motion, MotionValue, useTransform } from "framer-motion";

export default function OnDemand({
	scrollYProgress,
}: {
	scrollYProgress: MotionValue<number>;
}) {
	const scale = useTransform(scrollYProgress, [0, 0.3], [0.8, 1]);
	const rotate = useTransform(scrollYProgress, [0, 0.3], [-5, 0]);
	return (
		<>
			<div id="nes-2027" className="w-full h-screen flex items-center justify-center">
				<div className="w-full flex flex-col items-center justify-center gap-10 overflow-hidden">
					<AnimatedText
						className="leading-none text-white text-[200px]"
						text="NES 2027"
					/>
					<div className="flex flex-col gap-2 items-center justify-center overflow-hidden text-center">
						<AnimatedText
							className="text-white leading-[0.85] text-[120px]"
							text="Enter a world where ambition meets"
						/>
						<AnimatedText
							className="text-white leading-[0.85] text-[120px]"
							text="innovation, bringing together founders,"
						/>
						<AnimatedText
							className="text-white leading-[0.85] text-[120px]"
							text="investors, and visionary minds to explore"
						/>
						<AnimatedText
							className="text-white leading-[0.85] text-[120px]"
							text="opportunities and shape the future of business."
						/>
					</div>
				</div>
			</div>
			<motion.div
				style={{ scale, rotate }}
				className="w-full h-screen sticky top-0 left-0 overflow-hidden">
				<div className="w-full h-full">
					<video
						src="/TheFlowParty.mp4"
						loop
						autoPlay
						className="w-full h-full object-cover"
						muted
					/>
				</div>
				<div className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2">
					<h1 className="text-[45vw] uppercase leading-tight whitespace-nowrap tracking-[-5] font-humaneMedium text-white">
						RECAP
					</h1>
				</div>
				<div className="absolute bottom-5 text-center left-1/2 -translate-x-1/2">
					<h1 className="text-[22px] font-helveticaNeue leading-tight text-white uppercase">
						Think
						<span className="text-[34px] font-bodoniseventytwo leading-tight lowercase">
							{" "}
							big{" "}
						</span>
						build boldly and <br /> lead the future
					</h1>
				</div>
			</motion.div>
		</>
	);
}
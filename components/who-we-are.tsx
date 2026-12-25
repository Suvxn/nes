
"use client";
import Image from "next/image";
import { useRef } from "react";
import { AnimatedText } from "@/components";
import { motion, useScroll, useTransform } from "framer-motion";
import { emoji1, emoji2, emoji3, flowCurveText, whoweareline } from "@/public";
import { useAuth } from "./auth-provider";

export default function WhoWeAre() {
	const { openRegister } = useAuth();
	const container1Ref = useRef(null);
	const container2Ref = useRef(null);

	const { scrollYProgress: scrollYProgress1 } = useScroll({
		target: container1Ref,
		offset: ["start end", "end start"],
	});

	const { scrollYProgress: scrollYProgress2 } = useScroll({
		target: container2Ref,
		offset: ["start end", "end start"],
	});
	const cq = useTransform(scrollYProgress1, [0, 1], [0, 200]);
	const crq = useTransform(scrollYProgress1, [0, 1], [0, 40]);
	const mq = useTransform(scrollYProgress2, [0, 1], [0, -200]);
	const mrq = useTransform(scrollYProgress2, [0, 1], [0, 40]);

	return (
		<>
			<div id="who-we-are" className="w-full h-screen bg-greenColor pt-20">
				<div className="w-full flex items-center justify-between gap-5 p-10 h-full">
					<div className="w-1/2 flex flex-col justify-between gap-5 relative h-full">
						<div className="flex flex-col">
							<AnimatedText
								text="What is the"
								className="text-[250px] text-[#1c1c1c] overflow-hidden leading-[0.85]"
							/>
							<AnimatedText
								text="NES 2027"
								className="text-[250px] text-[#1c1c1c] overflow-hidden leading-[0.85]"
							/>
						</div>
						<div className="absolute top-1/2 -left-1/4 -translate-y-1/2 overflow-hidden">
							<Image
								src={whoweareline}
								alt="whoweareimg"
								width={300}
								height={300}
							/>
						</div>
						<div className="w-full flex justify-end items-end">
							<motion.p className="w-1/2 leading-tight text-lg uppercase font-helveticaNeue text-[#1c1c1c]">
								NES is NIT Rourkela&apos;s flagship entrepreneurship summit,
								bringing together startups, investors, and innovators.
								Since 2013, E-Cell NITR has been empowering young minds
								to turn bold ideas into reality.
							</motion.p>
						</div>
					</div>
					<div
						ref={container1Ref}
						className="w-1/2 relative h-full flex justify-end items-start">
						<Image
							src={flowCurveText}
							alt="flowCurveTextImg"
							width={750}
							height={750}
						/>
						<motion.div
							className="absolute top-0 right-12"
							style={{ y: cq, rotate: crq }}>
							<Image
								src={emoji1}
								alt="flowCurveTextImg"
								width={300}
								height={300}
							/>
						</motion.div>
						<button
							type="button"
							onClick={openRegister}
							aria-label="Register for NES 2027"
							className="absolute bottom-2 -right-6 z-30 pointer-events-auto cursor-pointer border-0 bg-transparent p-0 transition-transform hover:scale-105 active:scale-95">
							<div className="relative pointer-events-none">
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img
									src="/circlerotation.svg"
									alt="Rotating green register badge"
									width={1430}
									height={1100}
									loading="lazy"
									decoding="async"
									className="nes-spin-6s block h-auto w-[350px]"
								/>
								<span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[50px] uppercase leading-tight font-humaneMedium text-black tracking-wide">
									Register
								</span>
							</div>
						</button>

							</div>
						</div>
					</div>

		
			<div className="w-full h-screen bg-greenColor py-20">
				<div className="w-full flex h-full relative">
					<div
						ref={container2Ref}
						className="w-1/4 flex flex-col justify-between gap-5 relative h-full">
						<motion.div
							className="flex flex-col"
							style={{ y: mq, rotate: mrq }}>
							<Image
								src={emoji3}
								alt="emoji3img"
								width={300}
								height={300}
							/>
						</motion.div>
					</div>
					<div className="w-1/2 h-full flex justify-center items-center relative z-50">
						<div className="flex flex-col gap-14">
							<motion.p className="text-center leading-tight tracking-tight text-[18px] uppercase font-medium font-bodoniseventytwo text-[#1c1c1c] flex items-center justify-center gap-3 flex-col">
								WHO WE ARE
							</motion.p>
							<div className="w-full flex flex-col items-center justify-center overflow-hidden">
								<AnimatedText
									className="text-[#1c1c1c] leading-[0.85] text-[200px] overflow-hidden"
									text="A Visionary and"
								/>
								<AnimatedText
									className="text-[#1c1c1c] leading-[0.85] text-[200px] overflow-hidden"
									text="Ambitious community"
								/>
								<AnimatedText
									className="text-[#1c1c1c] leading-[0.85] text-[200px] overflow-hidden"
									text="for Founders and"
								/>
								<AnimatedText
									className="text-[#1c1c1c] leading-[0.85] text-[200px] overflow-hidden"
									text="Innovators to connect"
								/>
							</div>
						</div>
						<motion.div
							className="absolute -bottom-40 -right-10 overflow-hidden"
							style={{ y: mq, rotate: mrq }}>
							<Image
								src={emoji2}
								alt="emoji2img"
								width={300}
								height={300}
							/>
						</motion.div>
					</div>
					<div className="w-1/4 h-full overflow-hidden">
						<Image
							src={whoweareline}
							alt="whoweareimg"
							width={400}
							height={400}
							className="absolute top-1/2 -right-20 -translate-y-1/2"
						/>
					</div>
				</div>
			</div>
		</>
	);
}

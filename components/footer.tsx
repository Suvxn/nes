
"use client";

import Button from "./button";
import Image from "next/image";
import { motion } from "framer-motion";
import { flowCurveTextCopy } from "@/public";
import { useAuth } from "./auth-provider";

export default function Footer() {
	const { openRegister } = useAuth();
	return (
		<div className="w-full bg-[#071A17] px-10 pt-40">
			<h1 className="text-[25vw] uppercase leading-none text-center tracking-[-5] font-humaneMedium text-white">
				join the movement
			</h1>
			<div className="relative w-full flex items-center justify-center">
				<Image
					src={flowCurveTextCopy}
					alt=""
					width={1000}
					height={1000}
					className="w-[70%] h-full object-cover"
				/>
				<button
					type="button"
					onClick={openRegister}
					aria-label="Register for NES 2027"
					className="absolute -bottom-20 right-80 z-30 pointer-events-auto cursor-pointer border-0 bg-transparent p-0 transition-transform hover:scale-105 active:scale-95">
					<div className="relative pointer-events-none">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							src={"/circlerotation.svg"}
							alt="Rotating NES badge"
							width={1430}
							height={1100}
							loading="lazy"
							decoding="async"
							className="nes-spin-6s block h-auto w-[350px]"
						/>
						<h1 className="pointer-events-none text-[60px] absolute top-[47.5%] left-1/2 -translate-x-1/2 -translate-y-1/2 uppercase leading-tight font-humaneMedium text-black">
							Register
						</h1>
					</div>
				</button>
			</div>
			<div className="w-full flex items-center justify-center py-40">
				<Button title="register now" onClick={openRegister} />
			</div>
		</div>
	);
}
	

import Button from "./button";
import Image from "next/image";
import { motion } from "framer-motion";
import { flowCurveTextCopy } from "@/public";

export default function Footer() {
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
				<div className="absolute -bottom-20 right-80">
					<div className="relative">
						<motion.img
							animate={{
								rotate: [0, 360],
								transition: {
									duration: 6,
									ease: "linear",
									repeat: Infinity,
								},
							}}
							src={"/circlerotation.svg"}
							alt="Rotating NES badge"
							width={1430}
							height={1100}
							className="block h-auto w-[350px]"
						/>
						<h1 className="text-[60px] absolute top-[47.5%] left-1/2 -translate-x-1/2 -translate-y-1/2 uppercase leading-tight font-humaneMedium text-black">
							Register
						</h1>
					</div>
				</div>
			</div>
			<div className="w-full flex items-center justify-center py-40">
				<Button title="register now" />
			</div>
		</div>
	);
}
	
// import { Eye } from "@/components";
import { motion, MotionValue, useTransform } from "framer-motion";

export default function Hero({
	scrollYProgress,
}: {
	scrollYProgress: MotionValue<number>;
}) {
	const scale = useTransform(scrollYProgress, [0, 1], [1, 0.8]);
	const rotate = useTransform(scrollYProgress, [0, 1], [0, -5]);
	return (
		<motion.div
			id="home"
			style={{ scale, rotate }}
			className="w-full h-screen bg-heroColor sticky top-0 left-0 pb-[10vh] overflow-hidden">
		<motion.div
			aria-hidden="true"
			initial={{ clipPath: "inset(0 100% 0 0)" }}
			animate={{ clipPath: "inset(0 0% 0 0)" }}
			transition={{ duration: 2, ease: "easeInOut" }}
			className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
			style={{ backgroundImage: "url('/background.svg')" }}
		/>
		<div className="absolute top-1/2 left-1/2 z-10 -translate-y-1/2 -translate-x-1/2">
				<h1 className="text-[45vw] uppercase leading-none tracking-[-5] font-humaneMedium text-white relative">
					nes
					<motion.img
						src="/eye1.svg"
						alt=""
						aria-hidden="true"
						width={900}
						height={715}
						initial={{ clipPath: "inset(0 0 100% 0)" }}
						animate={{ clipPath: "inset(0 0 0 0)" }}
						transition={{ duration: 2, ease: "easeInOut", delay: 0.5 }}
						className="absolute -bottom-20 left-1/2 z-10 h-[65vh] max-h-[584px] w-auto max-w-[80vw] -translate-x-1/2 object-contain object-bottom"
					/>
					<div className="absolute bottom-28 -right-56 ">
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
								alt="Rotating green register badge"
								width={1430}
								height={1100}
								className="block h-auto w-[350px]"
							/>
							<span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[50px] uppercase leading-tight font-humaneMedium text-black tracking-wide">
								Register
							</span>
						</div>
					</div>
				</h1>
			</div>
			{/* <Eye /> */}
            <div className="absolute bottom-5 left-1/2 z-10 w-full -translate-x-1/2 px-4 text-center">
                    <h1 className="text-[18px] font-helveticaNeue leading-tight text-white uppercase">
                        NES is where ambitious minds build{" "}
                        <span className="text-[24px] font-bodoniseventytwo leading-tight lowercase text-[#D6B56D]">
                        empires
                        </span>
                        , connect with visionaries, <br /> and turn bold{" "}
                        <span className="text-[24px] font-bodoniseventytwo leading-tight lowercase text-[#18A66A]">
                        ideas
                        </span>
                        {" "}into reality.
                    </h1>
            </div>
			<div className="absolute -top-20 -right-20 z-10">
				<motion.img
					src={"/linedraw.svg"}
					alt="right eye"
					width={300}
					height={300}
					className="w-full h-full rotate-[110deg]"
				/>
			</div>
			<div className="absolute bottom-20 -left-20 z-10">
				<motion.img
					src={"/linedraw.svg"}
					alt="right eye"
					width={300}
					height={300}
					className="w-full h-full"
				/>
			</div>
		</motion.div>
	);
}
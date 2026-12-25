"use client";
import "swiper/css";
import Image from "next/image";
import { tutorsItems } from "@/constants";
import { Swiper, SwiperSlide } from "swiper/react";
import { AnimatedText, Button, Sticky } from "@/components";
import { motion, MotionValue, useTransform } from "framer-motion";
import { useAuth } from "./auth-provider";

export default function TheTutors({
	scrollYProgress,
}: {
	scrollYProgress: MotionValue<number>;
}) {
	const { openRegister } = useAuth();
	const rotate = useTransform(scrollYProgress, [0, 0.8], [8, 0]);
	const scale = useTransform(scrollYProgress, [0, 0.8], [0.8, 1]);
	return (
		<motion.div
			id="guest-speakers"
			style={{ scale, rotate }}
			className="w-full min-h-screen bg-[#010101] sticky top-0 left-0">
			<div className="w-full flex items-center justify-between gap-2 pt-60 px-10">
				<AnimatedText
					text="Guest Speakers"
					className="text-[200px] uppercase leading-none font-humaneMedium text-white"
				/>
				<h1 className="text-[22px] font-helveticaNeue leading-[0.9] text-white uppercase text-right">
					Experienced{" "}
					<span className="text-[32px] font-bodoniseventytwo leading-[0.9] lowercase">
						voices{" "}
					</span>
					from the <br />
					entrepreneurial{" "}
					<span className="text-[32px] font-bodoniseventytwo leading-[0.9] lowercase">
						{" "}
						ecosystem <br />
					</span>
					shaping{" "}
					<span className="text-[32px] font-bodoniseventytwo leading-[0.9] lowercase">
						tomorrow.
					</span>
				</h1>
			</div>
			<div className="slider-container w-full flex flex-col gap-10">
				<div className="w-full">
					<div className="overflow-hidden">
						<Swiper
							loop
							breakpoints={{
								0: {
									slidesPerView: 1,
								},
								400: {
									slidesPerView: 1,
								},
								768: {
									slidesPerView: 1,
								},
								1024: {
									slidesPerView: 2,
								},
								1490: {
									slidesPerView: 3,
								},
							}}>
							{tutorsItems.map((item) => (
								<SwiperSlide key={item.id}>
									<div
										className="swiper-slide h-[1000px] cursor-pointer relative overflow-hidden"
										style={{
											background: item.color,
										}}>
										<Image
											src={item.img}
											alt={item.title}
											fill
											loading="lazy"
											sizes="(max-width: 1024px) 100vw, (max-width: 1490px) 50vw, 33vw"
											className="w-full h-full object-cover"
										/>
										<div className="absolute w-full h-full p-8">
											<div className="w-full h-full flex flex-col justify-end items-end">
												<div className="flex w-full items-center justify-between gap-5 flex-col">
													<div className="flex flex-col gap-2">
														<h2 className="text-[120px] uppercase tracking-wide leading-[0.8] text-white font-humaneMedium">
															{item.title}
														</h2>
													</div>
													<div className="flex items-end justify-end">
														<p
															className={`text-[16px] leading-tight font-helveticaNeue tracking-tight py-2 px-4 rounded-full uppercase ${
																item.id === 1 ? "text-white" : "text-[#1c1c1c]"
															}`}
															style={{
																background: item.color,
															}}>
															{item.btn}
														</p>
													</div>
												</div>
											</div>
										</div>
									</div>
								</SwiperSlide>
							))}
							<Sticky />
						</Swiper>
					</div>
				</div>
			</div>
			<div className="w-full flex items-center justify-center px-10 py-40 gap-20">
				<div className="flex items-end justify-end">
					<div>
						<h2 className="text-[120px] uppercase tracking-wide leading-[0.8] text-[#D6B56D] font-humaneMedium">
							6
						</h2>
					</div>
					<div>
						<p className="text-[16px] leading-tight font-helveticaNeue tracking-tight py-2 px-4 rounded-full uppercase text-white/50">
							Guest <br /> Speakers
						</p>
					</div>
				</div>
				<div className="flex items-end justify-end">
					<div>
						<h2 className="text-[120px] uppercase tracking-wide leading-[0.8] text-[#18A66A] font-humaneMedium">
							IDEAS
						</h2>
					</div>
					<div>
						<p className="text-[16px] leading-tight font-helveticaNeue tracking-tight py-2 px-4 rounded-full uppercase text-white/50">
							That <br /> Inspire
						</p>
					</div>
				</div>
				<div className="flex items-end justify-end">
					<div>
						<h2 className="text-[120px] uppercase tracking-wide leading-[0.8] text-[#D6B56D] font-humaneMedium">
							INSIGHT
						</h2>
					</div>
					<div>
						<p className="text-[16px] leading-tight font-helveticaNeue tracking-tight py-2 px-4 rounded-full uppercase text-white/50">
							From <br /> Leaders
						</p>
					</div>
				</div>
				<div className="flex items-end justify-end">
					<div>
						<h2 className="text-[120px] uppercase tracking-wide leading-[0.8] text-white font-humaneMedium">
							IMPACT
						</h2>
					</div>
					<div>
						<p className="text-[16px] leading-tight font-helveticaNeue tracking-tight py-2 px-4 rounded-full uppercase text-white/50">
							Beyond <br /> Limits
						</p>
					</div>
				</div>
			</div>
			<div className="w-full flex items-center justify-center py-10">
				<Button title="REGISTER" className="px-7 py-3 text-lg" onClick={openRegister} />
			</div>
		</motion.div>
	);
}
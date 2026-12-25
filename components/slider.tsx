"use client";
import "swiper/css";
import Image from "next/image";
import { motion } from "framer-motion";
import { Sticky } from "@/components";
import { eventItems } from "@/constants";
import { FreeMode } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

export default function Slider() {
	return (
		<div className="slider-container w-full flex flex-col gap-10">
			<div className="w-full">
				<div className="overflow-hidden">
					<Swiper
						modules={[FreeMode]}
						freeMode={{
							enabled: true,
							momentum: true,
							sticky: true,
						}}
						grabCursor
						speed={700}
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
						{eventItems.map((item, index) => (
							<SwiperSlide key={item.id}>
								<motion.div
									initial={{ opacity: 0, y: 100 }}
									whileInView={{ opacity: 1, y: 0 }}
									viewport={{ once: true, amount: 0.25 }}
									transition={{
										duration: 0.55,
										delay: Math.min(index, 3) * 0.06,
										ease: [0.22, 1, 0.36, 1],
									}}
									className="swiper-slide relative h-[800px] cursor-pointer overflow-hidden">
									<Image
										src={item.src}
										alt={item.title1}
										width={1000}
										height={1000}
										loading="lazy"
										sizes="(max-width: 1024px) 100vw, (max-width: 1490px) 50vw, 33vw"
										className="w-full h-full object-cover"
									/>
									<div className="absolute top-0 w-full h-full p-8">
										<div className="w-full h-full flex flex-col justify-between">
											<div className="flex w-full items-start justify-between gap-2">
												<div className="flex flex-col gap-2">
													<h2
														className="text-[20px] uppercase leading-[0.9]"
														style={{ color: item.color }}>
														{item.heading1}
														<br />
														{item.heading2}
													</h2>
														
												</div>
												<div className="flex items-end justify-end">
													<p
														className="text-[16px] leading-tight font-helveticaNeue tracking-tight border-[1.5px] py-1 px-3 rounded-full uppercase"
														style={{
															color: item.color,
															borderColor: item.color,
														}}>
														{item.btn}
													</p>
												</div>
											</div>
											<div className="flex w-full items-start justify-between gap-2">
												<div className="flex flex-col gap-2">
													<h2 className="text-[90px] uppercase tracking-wide leading-[0.8] text-white font-humaneMedium">
														{item.title1}
														<br />
														{item.title2}
													</h2>
												</div>
											</div>
										</div>
									</div>
								</motion.div>
							</SwiperSlide>
						))}
						<Sticky />
					</Swiper>
				</div>
			</div>
		</div>
	);
}

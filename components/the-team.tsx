"use client";

import "swiper/css";
import { Suspense } from "react";
import Image from "next/image";
import { teamItems } from "@/constants";
import { Autoplay, FreeMode } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { AnimatedText } from "@/components";

export default function TheTeam() {
	return (
		<section id="our-team" className="w-full bg-[#010101] py-24 text-white">
			<div className="px-6 sm:px-10">
				<AnimatedText
					text="Our Team"
					className="text-[clamp(4rem,10vw,8rem)] leading-[0.82] text-white"
				/>
			</div>
			<div className="mt-12 overflow-hidden">
				<Suspense
					fallback={
						<div
							aria-hidden="true"
							className="h-[min(65vh,680px)] min-h-[400px] w-full bg-[#071A17]"
						/>
					}>
				<Swiper
					modules={[Autoplay, FreeMode]}
					loop
					grabCursor
					speed={5000}
					spaceBetween={16}
					autoplay={{
						delay: 0,
						disableOnInteraction: false,
						pauseOnMouseEnter: true,
					}}
					freeMode={{
						enabled: true,
						momentum: false,
					}}
					breakpoints={{
						0: { slidesPerView: 1 },
						640: { slidesPerView: 2 },
						1024: { slidesPerView: 3 },
						1490: { slidesPerView: 4 },
					}}>
					{teamItems.map((member) => (
						<SwiperSlide key={member.id}>
							<article className="relative h-[min(65vh,680px)] min-h-[400px] overflow-hidden">
								<Image
									src={member.img}
									alt={member.title}
									fill
									loading="lazy"
									sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1490px) 33vw, 25vw"
									className="object-cover"
								/>
								<div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
								<div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-4 p-6 sm:p-8">
									<h2 className="font-humaneMedium text-6xl uppercase leading-[0.85] sm:text-7xl">
										{member.title}
									</h2>
									<p
										className="rounded-full border px-4 py-2 font-helveticaNeue text-sm uppercase leading-tight"
										style={{
											borderColor: member.color,
											color: member.color,
										}}>
										{member.btn}
									</p>
								</div>
							</article>
						</SwiperSlide>
					))}
				</Swiper>
				</Suspense>
			</div>
		</section>
	);
}
